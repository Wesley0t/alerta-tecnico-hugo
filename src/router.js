const { normalizeRole, normalizeUserRole, normalizeSeverity, severityLabel } = require('./roles');
const { createGoogleSheetsSync } = require('./googleSheetsSync');

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_COOKIE = 'alerta_session';

function formatDateBR(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = String(isoDate).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const result = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) result[k] = decodeURIComponent(v);
  }
  return result;
}

function isSecureRequest(req) {
  return (
    process.env.VERCEL === '1' ||
    String(req.headers['x-forwarded-proto'] || '').toLowerCase() === 'https'
  );
}

function buildSessionCookie(token, req, maxAgeSeconds = 7 * 24 * 60 * 60) {
  const securePart = isSecureRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAgeSeconds}${securePart}`;
}

function clearSessionCookie(req) {
  const securePart = isSecureRequest(req) ? '; Secure' : '';
  return `${SESSION_COOKIE}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${securePart}`;
}

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req) {
  if (req.body !== undefined) {
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(req.body.trim() ? JSON.parse(req.body) : {});
      } catch {
        return Promise.reject(Object.assign(new Error('JSON inválido no corpo da requisição.'), { statusCode: 400 }));
      }
    }
    if (Buffer.isBuffer(req.body)) {
      const str = req.body.toString('utf-8');
      try {
        return Promise.resolve(str.trim() ? JSON.parse(str) : {});
      } catch {
        return Promise.reject(Object.assign(new Error('JSON inválido no corpo da requisição.'), { statusCode: 400 }));
      }
    }
    if (req.body && typeof req.body === 'object') {
      return Promise.resolve(req.body);
    }
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    let bytes = 0;
    const MAX_BYTES = 1024 * 1024;

    req.on('data', (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BYTES) {
        reject(Object.assign(new Error('Payload muito grande.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf-8');
    });

    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('JSON inválido no corpo da requisição.'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => reject(err));
  });
}

function csvEscape(value) {
  const str = String(value ?? '');
  if (/[;"\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function createApiHandler(store, { sheetsSync } = {}) {
  const sync = sheetsSync || createGoogleSheetsSync();

  async function syncAllToSheets() {
    if (!sync.isConfigured()) {
      return { configured: false, synced: false };
    }
    const [notifications, technicians] = await Promise.all([
      store.listNotifications(),
      store.listTechnicians({ includeInactive: true }),
    ]);
    return sync.syncFullSnapshot(notifications, technicians);
  }

  return async function handleApi(req, res, url) {
    const { pathname, searchParams } = url;
    const method = req.method.toUpperCase();

    try {
      // --- Public Routes ---
      if (method === 'GET' && pathname === '/api/health') {
        return sendJson(res, 200, {
          ok: true,
          storage: store.driver || 'sqlite',
        });
      }

      const cookies = parseCookies(req);
      const sessionToken = cookies[SESSION_COOKIE] || '';

      // GET /api/auth/me
      if (method === 'GET' && pathname === '/api/auth/me') {
        const session = await (store.getSession ? store.getSession(sessionToken) : null);
        if (session && session.user) {
          const headers = session.refreshedSessionToken
            ? { 'Set-Cookie': buildSessionCookie(session.refreshedSessionToken, req) }
            : {};
          return sendJson(res, 200, { authenticated: true, needs_setup: false, user: session.user }, headers);
        }
        const hasUsers = await store.hasAnyUser();
        return sendJson(res, 200, { authenticated: false, needs_setup: !hasUsers, user: null });
      }

      // POST /api/auth/setup (creates the very first Admin account only when 0 users exist)
      if (method === 'POST' && pathname === '/api/auth/setup') {
        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (name.length < 2) {
          return sendJson(res, 400, { error: 'Informe o nome do administrador (mínimo 2 caracteres).' });
        }
        if (!EMAIL_REGEX.test(email)) {
          return sendJson(res, 400, { error: 'Informe um e-mail válido.' });
        }
        if (password.length < 6) {
          return sendJson(res, 400, { error: 'A senha deve ter pelo menos 6 caracteres.' });
        }

        const result = await store.registerFirstAdmin({ name, email, password });
        return sendJson(
          res,
          201,
          { authenticated: true, user: result.user },
          { 'Set-Cookie': buildSessionCookie(result.sessionToken, req) }
        );
      }

      // POST /api/auth/login
      if (method === 'POST' && pathname === '/api/auth/login') {
        const body = await readJsonBody(req);
        const email = String(body.email || '').trim().toLowerCase();
        const password = String(body.password || '');

        if (!EMAIL_REGEX.test(email) || !password) {
          return sendJson(res, 400, { error: 'Informe e-mail e senha para entrar.' });
        }

        const result = await store.login({ email, password });
        return sendJson(
          res,
          200,
          { authenticated: true, user: result.user },
          { 'Set-Cookie': buildSessionCookie(result.sessionToken, req) }
        );
      }

      // POST /api/auth/logout
      if (method === 'POST' && pathname === '/api/auth/logout') {
        await store.logout(sessionToken);
        return sendJson(res, 200, { ok: true }, { 'Set-Cookie': clearSessionCookie(req) });
      }

      // --- Authentication Guard for all other /api/* routes ---
      const activeSession = await (store.getSession ? store.getSession(sessionToken) : null);
      const currentUser = activeSession ? activeSession.user : null;
      if (!currentUser) {
        return sendJson(res, 401, { error: 'Sessão expirada ou não autenticado. Faça login.' });
      }
      if (activeSession.refreshedSessionToken) {
        res.setHeader('Set-Cookie', buildSessionCookie(activeSession.refreshedSessionToken, req));
      }

      const isAdmin = currentUser.role === 'admin';

      // --- Admin Google Sheets Sync Routes (ADMIN ONLY) ---
      if (pathname === '/api/admin/google-sheets/status' && method === 'GET') {
        if (!isAdmin) {
          return sendJson(res, 403, { error: 'Acesso restrito ao administrador.' });
        }
        return sendJson(res, 200, sync.getStatus());
      }

      if (pathname === '/api/admin/google-sheets/sync' && method === 'POST') {
        if (!isAdmin) {
          return sendJson(res, 403, { error: 'Acesso restrito ao administrador.' });
        }
        if (!sync.isConfigured()) {
          return sendJson(res, 400, {
            error:
              'Planilha do Google Drive não configurada. Defina GOOGLE_SHEETS_WEBHOOK_URL no ambiente.',
          });
        }
        const [notifications, technicians] = await Promise.all([
          store.listNotifications(),
          store.listTechnicians({ includeInactive: true }),
        ]);
        const result = await sync.syncFullSnapshot(notifications, technicians);
        if (!result.synced) {
          return sendJson(res, 502, {
            error: result.error || 'Não foi possível sincronizar com a planilha do Google Drive.',
            status: sync.getStatus(),
          });
        }
        return sendJson(res, 200, {
          ok: true,
          notifications_synced: notifications.length,
          technicians_synced: technicians.length,
          status: sync.getStatus(),
        });
      }

      // --- Admin Deletion Requests Routes (ADMIN ONLY) ---
      if (
        pathname === '/api/admin/deletion-requests' ||
        pathname.startsWith('/api/admin/deletion-requests/')
      ) {
        if (!isAdmin) {
          return sendJson(res, 403, { error: 'Acesso restrito ao administrador.' });
        }

        if (method === 'GET' && pathname === '/api/admin/deletion-requests') {
          const status = searchParams.get('status') || 'pending';
          const deletionRequests = await store.listDeletionRequests({ status });
          return sendJson(res, 200, { deletion_requests: deletionRequests });
        }

        const reviewMatch = pathname.match(/^\/api\/admin\/deletion-requests\/(\d+)\/(approve|reject)$/);
        if (method === 'POST' && reviewMatch) {
          const reqId = Number(reviewMatch[1]);
          const action = reviewMatch[2];
          const reviewer = {
            reviewed_by_id: currentUser.id,
            reviewed_by_name: currentUser.name,
          };

          if (action === 'approve') {
            const result = await store.approveDeletionRequest(reqId, reviewer);
            if (result.error === 'NOT_FOUND') {
              return sendJson(res, 404, { error: 'Solicitação de exclusão não encontrada.' });
            }
            if (result.error === 'ALREADY_REVIEWED') {
              return sendJson(res, 409, { error: 'Esta solicitação já foi analisada.' });
            }
            const sheetsSyncResult = await syncAllToSheets();
            return sendJson(res, 200, {
              approved: true,
              deletion_request: result.data.request,
              deleted_notification: result.data.deleted_notification,
              sheets_sync: sheetsSyncResult,
            });
          }

          if (action === 'reject') {
            const result = await store.rejectDeletionRequest(reqId, reviewer);
            if (result.error === 'NOT_FOUND') {
              return sendJson(res, 404, { error: 'Solicitação de exclusão não encontrada.' });
            }
            if (result.error === 'ALREADY_REVIEWED') {
              return sendJson(res, 409, { error: 'Esta solicitação já foi analisada.' });
            }
            return sendJson(res, 200, {
              rejected: true,
              deletion_request: result.data,
            });
          }
        }
      }

      // --- Admin Panel Routes (ADMIN ONLY) ---
      if (pathname === '/api/admin/users' || pathname.startsWith('/api/admin/users/')) {
        if (!isAdmin) {
          return sendJson(res, 403, { error: 'Acesso restrito ao administrador.' });
        }

        if (method === 'GET' && pathname === '/api/admin/users') {
          const users = await store.listUsers();
          return sendJson(res, 200, { users });
        }

        if (method === 'POST' && pathname === '/api/admin/users') {
          const body = await readJsonBody(req);
          const name = String(body.name || '').trim();
          const email = String(body.email || '').trim().toLowerCase();
          const password = String(body.password || '');
          const role = normalizeUserRole(body.role || 'user');

          if (name.length < 2) {
            return sendJson(res, 400, { error: 'Informe o nome do usuário (mínimo 2 caracteres).' });
          }
          if (!EMAIL_REGEX.test(email)) {
            return sendJson(res, 400, { error: 'Informe um e-mail válido.' });
          }
          if (password.length < 6) {
            return sendJson(res, 400, { error: 'A senha deve ter pelo menos 6 caracteres.' });
          }
          if (!role) {
            return sendJson(res, 400, { error: 'Perfil inválido. Escolha Administrador ou Usuário.' });
          }

          const user = await store.createUser({ name, email, password, role });
          return sendJson(res, 201, { user });
        }

        const userMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)$/);
        if (userMatch) {
          const targetId = decodeURIComponent(userMatch[1]);

          if (method === 'PUT' || method === 'PATCH') {
            const body = await readJsonBody(req);
            if (body.name !== undefined && String(body.name).trim().length < 2) {
              return sendJson(res, 400, { error: 'O nome deve ter pelo menos 2 caracteres.' });
            }
            if (body.role !== undefined && !normalizeUserRole(body.role)) {
              return sendJson(res, 400, { error: 'Perfil inválido. Escolha Administrador ou Usuário.' });
            }
            if (body.role !== undefined && targetId === currentUser.id && normalizeUserRole(body.role) !== 'admin') {
              return sendJson(res, 400, { error: 'Você não pode remover seu próprio acesso de administrador.' });
            }
            if (body.password !== undefined && body.password !== '' && String(body.password).length < 6) {
              return sendJson(res, 400, { error: 'A nova senha deve ter pelo menos 6 caracteres.' });
            }

            const updated = await store.updateUser(targetId, {
              name: body.name,
              role: body.role,
              password: body.password || undefined,
            });
            if (!updated) {
              return sendJson(res, 404, { error: 'Usuário não encontrado.' });
            }
            return sendJson(res, 200, { user: updated });
          }

          if (method === 'DELETE') {
            if (targetId === currentUser.id) {
              return sendJson(res, 400, { error: 'Você não pode excluir sua própria conta enquanto está logado.' });
            }
            const deleted = await store.deleteUser(targetId);
            if (!deleted) {
              return sendJson(res, 404, { error: 'Usuário não encontrado.' });
            }
            return sendJson(res, 200, { deleted });
          }
        }
      }

      // --- Dashboard ---
      if (method === 'GET' && pathname === '/api/dashboard') {
        const [summary, technicians, allNotifications] = await Promise.all([
          store.getDashboardSummary(),
          store.listTechnicians({ includeInactive: true }),
          store.listNotifications(),
        ]);
        return sendJson(res, 200, {
          summary,
          technicians,
          recent_notifications: allNotifications.slice(0, 10),
        });
      }

      // --- Technicians ---
      if (method === 'GET' && pathname === '/api/technicians') {
        const includeInactive = searchParams.get('include_inactive') !== 'false';
        const search = searchParams.get('search') || '';
        const technicians = await store.listTechnicians({ includeInactive, search });
        return sendJson(res, 200, { technicians });
      }

      // POST /api/technicians — ADMIN ONLY
      if (method === 'POST' && pathname === '/api/technicians') {
        if (!isAdmin) {
          return sendJson(res, 403, {
            error: 'Apenas administradores podem cadastrar novos técnicos.',
          });
        }

        const body = await readJsonBody(req);
        const name = String(body.name || '').trim();
        if (name.length < 2) {
          return sendJson(res, 400, { error: 'Informe o nome completo (mínimo 2 caracteres).' });
        }
        const role = normalizeRole(body.role || 'Técnico');
        if (!role) {
          return sendJson(res, 400, { error: 'Selecione um cargo válido: Técnico ou Auxiliar.' });
        }
        const technician = await store.createTechnician({
          name,
          role,
          active: body.active !== undefined ? Boolean(body.active) : true,
        });
        const sheetsSyncResult = sync.isConfigured()
          ? await sync.syncTechniciansSummary(await store.listTechnicians({ includeInactive: true }))
          : { configured: false, synced: false };
        return sendJson(res, 201, { technician, sheets_sync: sheetsSyncResult });
      }

      const techMatch = pathname.match(/^\/api\/technicians\/(\d+)$/);
      if (techMatch) {
        const id = Number(techMatch[1]);

        if (method === 'GET') {
          const technician = await store.getTechnicianById(id);
          if (!technician) {
            return sendJson(res, 404, { error: 'Técnico não encontrado.' });
          }
          const notifications = await store.listNotifications({ technicianId: id });
          return sendJson(res, 200, { technician, notifications });
        }

        if ((method === 'PUT' || method === 'PATCH' || method === 'DELETE') && !isAdmin) {
          return sendJson(res, 403, {
            error: 'Apenas administradores podem alterar ou excluir cadastros de técnicos.',
          });
        }

        if (method === 'PUT' || method === 'PATCH') {
          const body = await readJsonBody(req);
          if (body.name !== undefined && String(body.name).trim().length < 2) {
            return sendJson(res, 400, { error: 'O nome deve ter pelo menos 2 caracteres.' });
          }
          if (body.role !== undefined && !normalizeRole(body.role)) {
            return sendJson(res, 400, { error: 'Selecione um cargo válido: Técnico ou Auxiliar.' });
          }
          const updated = await store.updateTechnician(id, body);
          if (!updated) {
            return sendJson(res, 404, { error: 'Técnico não encontrado.' });
          }
          const sheetsSyncResult = sync.isConfigured()
            ? await sync.syncTechniciansSummary(await store.listTechnicians({ includeInactive: true }))
            : { configured: false, synced: false };
          return sendJson(res, 200, { technician: updated, sheets_sync: sheetsSyncResult });
        }

        if (method === 'DELETE') {
          const deleted = await store.deleteTechnician(id);
          if (!deleted) {
            return sendJson(res, 404, { error: 'Técnico não encontrado.' });
          }
          const sheetsSyncResult = await syncAllToSheets();
          return sendJson(res, 200, { deleted, sheets_sync: sheetsSyncResult });
        }
      }

      // --- Notifications ---
      if (method === 'GET' && pathname === '/api/notifications/export') {
        const technicianId = searchParams.get('technician_id');
        const search = searchParams.get('search') || '';
        const dateFrom = searchParams.get('date_from') || '';
        const dateTo = searchParams.get('date_to') || '';
        const notifications = await store.listNotifications({ technicianId, search, dateFrom, dateTo });

        const header = [
          'ID',
          'Data do Ocorrido',
          'Data da Notificação',
          'Nome',
          'Cargo',
          'Alerta Nº',
          'Total Alertas',
          'Gravidade',
          'ID Ordem de Serviço',
          'Descrição do Ocorrido',
          'Criado por',
        ].join(';');

        const rows = notifications.map((n) =>
          [
            n.id,
            formatDateBR(n.incident_date || n.notification_date),
            formatDateBR(n.notification_date),
            n.technician_name,
            n.technician_role || 'Técnico',
            n.alert_sequence,
            n.technician_total_alerts,
            severityLabel(n.severity),
            n.service_order_id,
            n.description,
            n.created_by_name || n.created_by_email || '',
          ]
            .map(csvEscape)
            .join(';')
        );

        const csv = '\uFEFF' + [header, ...rows].join('\r\n');
        res.writeHead(200, {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="notificacoes-tecnicos.csv"',
          'Cache-Control': 'no-store',
        });
        return res.end(csv);
      }

      if (method === 'GET' && pathname === '/api/notifications') {
        const technicianId = searchParams.get('technician_id');
        const search = searchParams.get('search') || '';
        const dateFrom = searchParams.get('date_from') || '';
        const dateTo = searchParams.get('date_to') || '';
        const notifications = await store.listNotifications({ technicianId, search, dateFrom, dateTo });
        return sendJson(res, 200, { notifications });
      }

      if (method === 'POST' && pathname === '/api/notifications') {
        const body = await readJsonBody(req);
        const technicianId = Number(body.technician_id);
        const serviceOrderId = String(body.service_order_id || '').trim();
        const incidentDate = String(body.incident_date || '').trim();
        const notificationDate = String(body.notification_date || '').trim();
        const severity =
          body.severity === undefined || body.severity === null || String(body.severity).trim() === ''
            ? 'moderado'
            : normalizeSeverity(body.severity);
        const description = String(body.description || '').trim();

        if (!Number.isInteger(technicianId) || technicianId <= 0) {
          return sendJson(res, 400, { error: 'Selecione um técnico ou auxiliar válido.' });
        }
        if (!serviceOrderId) {
          return sendJson(res, 400, { error: 'Informe o ID da ordem de serviço.' });
        }
        if (!DATE_REGEX.test(incidentDate)) {
          return sendJson(res, 400, { error: 'Informe a data do ocorrido no formato DD/MM/AAAA.' });
        }
        if (!DATE_REGEX.test(notificationDate)) {
          return sendJson(res, 400, { error: 'Informe a data da notificação no formato DD/MM/AAAA.' });
        }
        if (!severity) {
          return sendJson(res, 400, { error: 'Selecione uma gravidade válida (Moderado ou Grave).' });
        }
        if (description.length < 3) {
          return sendJson(res, 400, { error: 'Descreva o ocorrido (mínimo 3 caracteres).' });
        }

        const result = await store.createNotification({
          technician_id: technicianId,
          service_order_id: serviceOrderId,
          incident_date: incidentDate,
          notification_date: notificationDate,
          severity,
          description,
          created_by_id: currentUser.id,
          created_by_name: currentUser.name,
          created_by_email: currentUser.email,
        });

        if (result.error === 'NOT_FOUND_TECH') {
          return sendJson(res, 404, { error: 'Profissional selecionado não encontrado.' });
        }

        const sheetsSyncResult = sync.isConfigured()
          ? await sync.syncUpsertNotification(
              result.data,
              await store.listTechnicians({ includeInactive: true })
            )
          : { configured: false, synced: false };

        return sendJson(res, 201, { notification: result.data, sheets_sync: sheetsSyncResult });
      }

      const notifDeleteReqMatch = pathname.match(/^\/api\/notifications\/(\d+)\/deletion-request$/);
      if (method === 'POST' && notifDeleteReqMatch) {
        const notifId = Number(notifDeleteReqMatch[1]);
        const body = await readJsonBody(req);
        const reason = String(body.reason || '').trim();

        if (reason.length < 5) {
          return sendJson(res, 400, {
            error: 'Informe o motivo da solicitação de exclusão (mínimo 5 caracteres).',
          });
        }
        if (reason.length > 500) {
          return sendJson(res, 400, {
            error: 'O motivo deve ter no máximo 500 caracteres.',
          });
        }

        const result = await store.createDeletionRequest({
          notification_id: notifId,
          requested_by_id: currentUser.id,
          requested_by_name: currentUser.name,
          requested_by_email: currentUser.email,
          reason,
        });

        if (result.error === 'NOT_FOUND') {
          return sendJson(res, 404, { error: 'Notificação não encontrada.' });
        }
        if (result.error === 'ALREADY_PENDING') {
          return sendJson(res, 409, {
            error: 'Já existe uma solicitação de exclusão pendente para esta notificação.',
          });
        }

        return sendJson(res, 201, { deletion_request: result.data });
      }

      const notifMatch = pathname.match(/^\/api\/notifications\/(\d+)$/);
      if (notifMatch) {
        const id = Number(notifMatch[1]);

        if (method === 'GET') {
          const notification = await store.getNotificationById(id);
          if (!notification) {
            return sendJson(res, 404, { error: 'Notificação não encontrada.' });
          }
          return sendJson(res, 200, { notification });
        }

        if (method === 'PUT' || method === 'PATCH') {
          const body = await readJsonBody(req);
          const existing = await store.getNotificationById(id);
          if (!existing) {
            return sendJson(res, 404, { error: 'Notificação não encontrada.' });
          }

          // Profissional e datas são imutáveis após o registro da notificação.
          const changesTech =
            body.technician_id !== undefined && Number(body.technician_id) !== Number(existing.technician_id);
          const changesIncident =
            body.incident_date !== undefined &&
            String(body.incident_date).trim() !== String(existing.incident_date || existing.notification_date);
          const changesNotifDate =
            body.notification_date !== undefined &&
            String(body.notification_date).trim() !== String(existing.notification_date);
          if (changesTech || changesIncident || changesNotifDate) {
            return sendJson(res, 403, {
              error: 'O profissional e as datas não podem ser alterados após o registro da notificação.',
            });
          }

          if (body.service_order_id !== undefined && !String(body.service_order_id).trim()) {
            return sendJson(res, 400, { error: 'O ID da ordem de serviço não pode ficar vazio.' });
          }
          let nextSeverity = undefined;
          if (body.severity !== undefined) {
            nextSeverity = normalizeSeverity(body.severity);
            if (!nextSeverity) {
              return sendJson(res, 400, { error: 'Selecione uma gravidade válida (Moderado ou Grave).' });
            }
          }
          if (body.description !== undefined && String(body.description).trim().length < 3) {
            return sendJson(res, 400, { error: 'A descrição deve ter pelo menos 3 caracteres.' });
          }

          const result = await store.updateNotification(id, {
            service_order_id: body.service_order_id,
            severity: nextSeverity,
            description: body.description,
          });
          if (result.error === 'NOT_FOUND') {
            return sendJson(res, 404, { error: 'Notificação não encontrada.' });
          }
          if (result.error === 'NOT_FOUND_TECH') {
            return sendJson(res, 404, { error: 'Profissional selecionado não encontrado.' });
          }
          const sheetsSyncResult = sync.isConfigured()
            ? await sync.syncUpsertNotification(
                result.data,
                await store.listTechnicians({ includeInactive: true })
              )
            : { configured: false, synced: false };
          return sendJson(res, 200, { notification: result.data, sheets_sync: sheetsSyncResult });
        }

        if (method === 'DELETE') {
          if (!isAdmin) {
            return sendJson(res, 403, {
              error: 'Apenas administradores podem excluir notificações.',
            });
          }
          const deleted = await store.deleteNotification(id);
          if (!deleted) {
            return sendJson(res, 404, { error: 'Notificação não encontrada.' });
          }
          const sheetsSyncResult = await syncAllToSheets();
          return sendJson(res, 200, { deleted, sheets_sync: sheetsSyncResult });
        }
      }

      return sendJson(res, 404, { error: 'Rota da API não encontrada.' });
    } catch (err) {
      const status = err.statusCode || 500;
      return sendJson(res, status, { error: err.message || 'Erro interno no servidor.' });
    }
  };
}

module.exports = { createApiHandler };

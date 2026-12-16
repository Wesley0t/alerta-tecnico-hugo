const crypto = require('node:crypto');
const { normalizeRole, normalizeUserRole } = require('./db');

function sanitizePostgrestSearch(input) {
  return String(input || '')
    .trim()
    .replace(/[,()\\*]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function getLocalIsoDaysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function mapAuthUser(raw) {
  if (!raw) return null;
  const appMeta = raw.app_metadata || {};
  const role = appMeta.role === 'admin' ? 'admin' : 'user';
  const name =
    String(appMeta.name || '').trim() ||
    String(raw.email || '').split('@')[0] ||
    'Usuário';
  return {
    id: String(raw.id),
    name,
    email: raw.email,
    role,
    created_at: raw.created_at || null,
    last_sign_in_at: raw.last_sign_in_at || null,
  };
}

function createSupabaseStore({ url, secretKey, publishableKey = '' }) {
  const baseUrl = String(url || '').replace(/\/+$/, '');
  const apiKey = String(secretKey || '').trim();
  const authClientKey = String(publishableKey || secretKey || '').trim();

  if (!baseUrl || !apiKey) {
    throw new Error(
      'Configuração do Supabase incompleta: defina SUPABASE_URL e SUPABASE_SECRET_KEY no arquivo .env.'
    );
  }

  // Server-side session map (cookie token -> { accessToken, refreshToken, user, verifiedAt })
  const sessions = new Map();
  const VERIFY_TTL_MS = 60 * 1000;

  function buildAdminHeaders(extra = {}) {
    const headers = {
      apikey: apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...extra,
    };
    if (!apiKey.startsWith('sb_')) {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    return headers;
  }

  function buildAuthHeaders(extra = {}) {
    const headers = {
      apikey: authClientKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...extra,
    };
    return headers;
  }

  async function requestRest(resourcePath, { method = 'GET', query = null, body = null, headers = {} } = {}) {
    const qs = query ? `?${query.toString()}` : '';
    const res = await fetch(`${baseUrl}/rest/v1/${resourcePath}${qs}`, {
      method,
      headers: buildAdminHeaders(headers),
      body: body !== null ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let parsed = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!res.ok) {
      const msg =
        (parsed && typeof parsed === 'object' && (parsed.message || parsed.hint || parsed.error)) ||
        `Erro Supabase HTTP ${res.status}`;
      const err = new Error(msg);
      err.statusCode = res.status >= 400 && res.status < 500 ? res.status : 502;
      throw err;
    }

    return parsed;
  }

  async function requestAuth(authPath, { method = 'GET', body = null, headers = {}, admin = false } = {}) {
    const res = await fetch(`${baseUrl}/auth/v1/${authPath}`, {
      method,
      headers: admin ? buildAdminHeaders(headers) : buildAuthHeaders(headers),
      body: body !== null ? JSON.stringify(body) : undefined,
    });

    const text = await res.text();
    let parsed = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }

    if (!res.ok) {
      const rawMsg =
        (parsed &&
          typeof parsed === 'object' &&
          (parsed.msg || parsed.error_description || parsed.message || parsed.error)) ||
        `Erro Supabase Auth HTTP ${res.status}`;

      let friendly = rawMsg;
      const lower = String(rawMsg).toLowerCase();
      if (lower.includes('invalid login credentials')) {
        friendly = 'E-mail ou senha inválidos.';
      } else if (lower.includes('already been registered') || lower.includes('already exists')) {
        friendly = 'Já existe um usuário cadastrado com este e-mail.';
      } else if (lower.includes('password should be at least')) {
        friendly = 'A senha deve ter pelo menos 6 caracteres.';
      }

      const err = new Error(friendly);
      err.statusCode = res.status === 400 && lower.includes('invalid login') ? 401 : res.status >= 400 && res.status < 500 ? res.status : 502;
      throw err;
    }

    return parsed;
  }

  // --- Auth & Admin Users ---
  async function hasAnyUser() {
    const data = await requestAuth('admin/users?page=1&per_page=1', { admin: true });
    return Array.isArray(data?.users) && data.users.length > 0;
  }

  async function registerFirstAdmin({ name, email, password }) {
    const exists = await hasAnyUser();
    if (exists) {
      const err = new Error('O administrador inicial já foi configurado. Faça login normalmente.');
      err.statusCode = 409;
      throw err;
    }
    await createUser({ name, email, password, role: 'admin' });
    return login({ email, password });
  }

  async function login({ email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const data = await requestAuth('token?grant_type=password', {
      method: 'POST',
      body: { email: normalizedEmail, password: String(password || '') },
    });

    const user = mapAuthUser(data.user);
    const sessionToken = crypto.randomBytes(32).toString('hex');
    sessions.set(sessionToken, {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      user,
      verifiedAt: Date.now(),
    });
    return { sessionToken, user };
  }

  async function getSessionUser(sessionToken) {
    if (!sessionToken) return null;
    const entry = sessions.get(sessionToken);
    if (!entry) return null;

    if (Date.now() - entry.verifiedAt < VERIFY_TTL_MS) {
      return entry.user;
    }

    try {
      const rawUser = await requestAuth('user', {
        headers: { Authorization: `Bearer ${entry.accessToken}` },
      });
      entry.user = mapAuthUser(rawUser);
      entry.verifiedAt = Date.now();
      return entry.user;
    } catch {
      // Try refreshing token before expiring the session
      if (entry.refreshToken) {
        try {
          const refreshed = await requestAuth('token?grant_type=refresh_token', {
            method: 'POST',
            body: { refresh_token: entry.refreshToken },
          });
          entry.accessToken = refreshed.access_token;
          entry.refreshToken = refreshed.refresh_token;
          entry.user = mapAuthUser(refreshed.user);
          entry.verifiedAt = Date.now();
          return entry.user;
        } catch {
          sessions.delete(sessionToken);
          return null;
        }
      }
      sessions.delete(sessionToken);
      return null;
    }
  }

  async function logout(sessionToken) {
    if (!sessionToken) return;
    const entry = sessions.get(sessionToken);
    sessions.delete(sessionToken);
    if (entry?.accessToken) {
      try {
        await requestAuth('logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${entry.accessToken}` },
        });
      } catch {
        // Ignore logout network errors after local revocation
      }
    }
  }

  async function listUsers() {
    const data = await requestAuth('admin/users?page=1&per_page=200', { admin: true });
    const users = (data?.users || []).map(mapAuthUser);
    return users.sort((a, b) => {
      if (a.role !== b.role) return a.role === 'admin' ? -1 : 1;
      return a.name.localeCompare(b.name, 'pt-BR');
    });
  }

  async function createUser({ name, email, password, role = 'user' }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedRole = normalizeUserRole(role) || 'user';
    const data = await requestAuth('admin/users', {
      method: 'POST',
      admin: true,
      body: {
        email: normalizedEmail,
        password: String(password || ''),
        email_confirm: true,
        app_metadata: {
          role: normalizedRole,
          name: String(name || '').trim(),
        },
      },
    });
    return mapAuthUser(data.user || data);
  }

  async function updateUser(id, { name, role, password }) {
    const existingRaw = await requestAuth(`admin/users/${encodeURIComponent(String(id))}`, {
      admin: true,
    });
    const existing = mapAuthUser(existingRaw.user || existingRaw);
    if (!existing) return null;

    const nextAppMeta = {
      ...(existingRaw.app_metadata || {}),
      name: name !== undefined ? String(name).trim() : existing.name,
      role: role !== undefined ? normalizeUserRole(role) || existing.role : existing.role,
    };

    const payload = { app_metadata: nextAppMeta };
    if (password) {
      payload.password = String(password);
    }

    const updatedRaw = await requestAuth(`admin/users/${encodeURIComponent(String(id))}`, {
      method: 'PUT',
      admin: true,
      body: payload,
    });
    const updatedUser = mapAuthUser(updatedRaw.user || updatedRaw);

    // Update cached sessions for this user immediately so role changes take effect right away
    for (const [, entry] of sessions) {
      if (entry.user.id === updatedUser.id) {
        entry.user = updatedUser;
        entry.verifiedAt = 0;
      }
    }
    return updatedUser;
  }

  async function deleteUser(id) {
    const targetId = String(id);
    // Invalidate active sessions for deleted user first
    for (const [token, entry] of sessions) {
      if (entry.user.id === targetId) {
        sessions.delete(token);
      }
    }
    await requestAuth(`admin/users/${encodeURIComponent(targetId)}`, {
      method: 'DELETE',
      admin: true,
    });
    return { id: targetId };
  }

  // --- Technicians ---
  function mapTechnician(row) {
    return {
      id: Number(row.id),
      name: row.name,
      role: row.role || 'Técnico',
      active: Boolean(row.active),
      created_at: row.created_at,
      updated_at: row.updated_at,
      notification_count: Number(row.notification_count || 0),
      last_notification_date: row.last_notification_date || null,
    };
  }

  function mapNotification(row) {
    return {
      id: Number(row.id),
      technician_id: Number(row.technician_id),
      technician_name: row.technician_name,
      technician_role: row.technician_role || 'Técnico',
      technician_active: Boolean(row.technician_active),
      service_order_id: row.service_order_id,
      incident_date: row.incident_date || row.notification_date,
      notification_date: row.notification_date,
      description: row.description,
      created_at: row.created_at,
      updated_at: row.updated_at,
      alert_sequence: Number(row.alert_sequence || 0),
      technician_total_alerts: Number(row.technician_total_alerts || 0),
    };
  }

  async function listTechnicians({ includeInactive = true, search = '' } = {}) {
    const q = new URLSearchParams();
    q.set('select', '*');
    q.set('order', 'active.desc,notification_count.desc,name.asc');

    if (!includeInactive) {
      q.set('active', 'eq.true');
    }

    const cleaned = sanitizePostgrestSearch(search);
    if (cleaned) {
      q.set('or', `(name.ilike.*${cleaned}*,role.ilike.*${cleaned}*)`);
    }

    const rows = await requestRest('vw_technicians_summary', { query: q });
    return (rows || []).map(mapTechnician);
  }

  async function getTechnicianById(id) {
    const q = new URLSearchParams();
    q.set('select', '*');
    q.set('id', `eq.${Number(id)}`);
    q.set('limit', '1');

    const rows = await requestRest('vw_technicians_summary', { query: q });
    if (!rows || !rows.length) return null;
    return mapTechnician(rows[0]);
  }

  async function createTechnician({ name, role = 'Técnico', active = true }) {
    const normalizedRole = normalizeRole(role) || 'Técnico';
    const rows = await requestRest('technicians', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        name: name.trim(),
        role: normalizedRole,
        active: Boolean(active),
      },
    });
    const created = rows[0];
    return getTechnicianById(created.id);
  }

  async function updateTechnician(id, { name, role, active }) {
    const existing = await getTechnicianById(id);
    if (!existing) return null;

    const patch = {};
    if (name !== undefined) patch.name = String(name).trim();
    if (role !== undefined) patch.role = normalizeRole(role) || existing.role;
    if (active !== undefined) patch.active = Boolean(active);

    const q = new URLSearchParams();
    q.set('id', `eq.${Number(id)}`);

    await requestRest('technicians', {
      method: 'PATCH',
      query: q,
      headers: { Prefer: 'return=representation' },
      body: patch,
    });
    return getTechnicianById(id);
  }

  async function deleteTechnician(id) {
    const existing = await getTechnicianById(id);
    if (!existing) return null;

    const q = new URLSearchParams();
    q.set('id', `eq.${Number(id)}`);
    await requestRest('technicians', { method: 'DELETE', query: q });
    return existing;
  }

  // --- Notifications ---
  async function listNotifications({ technicianId = null, search = '', dateFrom = '', dateTo = '' } = {}) {
    const q = new URLSearchParams();
    q.set('select', '*');
    q.set('order', 'notification_date.desc,id.desc');

    if (technicianId !== null && technicianId !== '' && !Number.isNaN(Number(technicianId))) {
      q.append('technician_id', `eq.${Number(technicianId)}`);
    }
    if (dateFrom.trim()) {
      q.append('notification_date', `gte.${dateFrom.trim()}`);
    }
    if (dateTo.trim()) {
      q.append('notification_date', `lte.${dateTo.trim()}`);
    }

    const cleaned = sanitizePostgrestSearch(search);
    if (cleaned) {
      q.set(
        'or',
        `(technician_name.ilike.*${cleaned}*,technician_role.ilike.*${cleaned}*,service_order_id.ilike.*${cleaned}*,description.ilike.*${cleaned}*)`
      );
    }

    const rows = await requestRest('vw_notifications_detailed', { query: q });
    return (rows || []).map(mapNotification);
  }

  async function getNotificationById(id) {
    const q = new URLSearchParams();
    q.set('select', '*');
    q.set('id', `eq.${Number(id)}`);
    q.set('limit', '1');

    const rows = await requestRest('vw_notifications_detailed', { query: q });
    if (!rows || !rows.length) return null;
    return mapNotification(rows[0]);
  }

  async function createNotification({
    technician_id,
    service_order_id,
    incident_date,
    notification_date,
    description,
  }) {
    const tech = await getTechnicianById(Number(technician_id));
    if (!tech) return { error: 'NOT_FOUND_TECH' };

    const safeNotifDate = String(notification_date).trim();
    const safeIncidentDate = String(incident_date || safeNotifDate).trim();

    const rows = await requestRest('notifications', {
      method: 'POST',
      headers: { Prefer: 'return=representation' },
      body: {
        technician_id: Number(technician_id),
        service_order_id: String(service_order_id).trim(),
        incident_date: safeIncidentDate,
        notification_date: safeNotifDate,
        description: String(description).trim(),
      },
    });
    const created = rows[0];
    return { data: await getNotificationById(created.id) };
  }

  async function updateNotification(
    id,
    { technician_id, service_order_id, incident_date, notification_date, description }
  ) {
    const existing = await getNotificationById(id);
    if (!existing) return { error: 'NOT_FOUND' };

    const nextTechId = technician_id !== undefined ? Number(technician_id) : existing.technician_id;
    const tech = await getTechnicianById(nextTechId);
    if (!tech) return { error: 'NOT_FOUND_TECH' };

    const patch = {
      technician_id: nextTechId,
      service_order_id:
        service_order_id !== undefined ? String(service_order_id).trim() : existing.service_order_id,
      incident_date:
        incident_date !== undefined ? String(incident_date).trim() : existing.incident_date,
      notification_date:
        notification_date !== undefined ? String(notification_date).trim() : existing.notification_date,
      description: description !== undefined ? String(description).trim() : existing.description,
    };

    const q = new URLSearchParams();
    q.set('id', `eq.${Number(id)}`);

    await requestRest('notifications', {
      method: 'PATCH',
      query: q,
      headers: { Prefer: 'return=representation' },
      body: patch,
    });
    return { data: await getNotificationById(id) };
  }

  async function deleteNotification(id) {
    const existing = await getNotificationById(id);
    if (!existing) return null;

    const q = new URLSearchParams();
    q.set('id', `eq.${Number(id)}`);
    await requestRest('notifications', { method: 'DELETE', query: q });
    return existing;
  }

  async function getDashboardSummary() {
    const sevenDaysAgo = getLocalIsoDaysAgo(7);
    const recentQ = new URLSearchParams();
    recentQ.set('select', 'id');
    recentQ.set('notification_date', `gte.${sevenDaysAgo}`);

    const [technicians, recent7] = await Promise.all([
      listTechnicians({ includeInactive: true }),
      requestRest('notifications', { query: recentQ }),
    ]);

    const totalTechnicians = technicians.length;
    const activeTechnicians = technicians.filter((t) => t.active).length;
    const totalNotifications = technicians.reduce((acc, t) => acc + t.notification_count, 0);
    const techsWithAlerts = technicians.filter((t) => t.notification_count > 0);

    let topTech = null;
    for (const t of techsWithAlerts) {
      if (
        !topTech ||
        t.notification_count > topTech.notification_count ||
        (t.notification_count === topTech.notification_count &&
          String(t.last_notification_date || '') > String(topTech.last_notification_date || ''))
      ) {
        topTech = t;
      }
    }

    return {
      total_technicians: totalTechnicians,
      active_technicians: activeTechnicians,
      total_notifications: totalNotifications,
      notifications_last_7_days: (recent7 || []).length,
      technicians_with_alerts: techsWithAlerts.length,
      top_technician: topTech
        ? {
            id: topTech.id,
            name: topTech.name,
            role: topTech.role || 'Técnico',
            notification_count: topTech.notification_count,
          }
        : null,
    };
  }

  function close() {
    sessions.clear();
  }

  return {
    driver: 'supabase',
    hasAnyUser,
    registerFirstAdmin,
    login,
    getSessionUser,
    logout,
    listUsers,
    createUser,
    updateUser,
    deleteUser,
    listTechnicians,
    getTechnicianById,
    createTechnician,
    updateTechnician,
    deleteTechnician,
    listNotifications,
    getNotificationById,
    createNotification,
    updateNotification,
    deleteNotification,
    getDashboardSummary,
    close,
  };
}

module.exports = { createSupabaseStore };

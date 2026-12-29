const http = require('node:http');
const test = require('node:test');
const assert = require('node:assert/strict');
const { createAppServer } = require('../src/server');

async function startTestServer(opts = { dbPath: ':memory:' }) {
  const { server } = createAppServer(opts);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return { server, baseUrl };
}

function extractCookie(res) {
  const setCookie = res.headers.get('set-cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

test('SQLite store: auth, RBAC (only admin creates technicians), incident_date, and BR CSV', async (t) => {
  const { server, baseUrl } = await startTestServer({ dbPath: ':memory:' });
  t.after(() => server.close());

  // 1. Unauthenticated state reports needs_setup=true and blocks protected routes with 401
  const meInitial = await (await fetch(`${baseUrl}/api/auth/me`)).json();
  assert.equal(meInitial.authenticated, false);
  assert.equal(meInitial.needs_setup, true);

  const unauthDash = await fetch(`${baseUrl}/api/dashboard`);
  assert.equal(unauthDash.status, 401);

  // 2. First-access Admin setup
  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Hugo Admin',
      email: 'admin@isp.com.br',
      password: 'password123',
    }),
  });
  assert.equal(setupRes.status, 201);
  const adminCookie = extractCookie(setupRes);
  const setupBody = await setupRes.json();
  assert.equal(setupBody.user.role, 'admin');

  // Second setup attempt must be rejected with 409
  const secondSetup = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Outro', email: 'other@isp.com.br', password: 'password123' }),
  });
  assert.equal(secondSetup.status, 409);

  // 3. Admin creates technicians and a normal user
  const tech1Res = await fetch(`${baseUrl}/api/technicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ name: 'Carlos Silva', role: 'Técnico' }),
  });
  assert.equal(tech1Res.status, 201);
  const { technician: tech1 } = await tech1Res.json();

  const createNormalUserRes = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      name: 'Operador Normal',
      email: 'operador@isp.com.br',
      password: 'userpass123',
      role: 'user',
    }),
  });
  assert.equal(createNormalUserRes.status, 201);

  // 4. Normal user logs in
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'operador@isp.com.br', password: 'userpass123' }),
  });
  assert.equal(loginRes.status, 200);
  const userCookie = extractCookie(loginRes);
  const loginBody = await loginRes.json();
  assert.equal(loginBody.user.role, 'user');

  // 5. Normal user CANNOT create technicians (403) and CANNOT access admin users (403)
  const forbiddenTech = await fetch(`${baseUrl}/api/technicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({ name: 'Tentativa Invalida', role: 'Auxiliar' }),
  });
  assert.equal(forbiddenTech.status, 403);

  const forbiddenAdmin = await fetch(`${baseUrl}/api/admin/users`, {
    headers: { Cookie: userCookie },
  });
  assert.equal(forbiddenAdmin.status, 403);

  // 6. Normal user CAN create notifications with BOTH incident_date and notification_date
  const n1Res = await fetch(`${baseUrl}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: userCookie },
    body: JSON.stringify({
      technician_id: tech1.id,
      service_order_id: 'OS-2040',
      incident_date: '2026-12-14',
      notification_date: '2026-12-16',
      description: 'Atendimento sem teste de potência óptica.',
    }),
  });
  assert.equal(n1Res.status, 201);
  const { notification: n1 } = await n1Res.json();
  assert.equal(n1.incident_date, '2026-12-14');
  assert.equal(n1.notification_date, '2026-12-16');
  assert.equal(n1.alert_sequence, 1);
  assert.equal(n1.created_by_name, 'Operador Normal');
  assert.equal(n1.created_by_email, 'operador@isp.com.br');

  // 7. CSV export includes Data do Ocorrido and Data da Notificação in DD/MM/YYYY
  const csvRes = await fetch(`${baseUrl}/api/notifications/export`, {
    headers: { Cookie: userCookie },
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.match(csvText, /Data do Ocorrido/);
  assert.match(csvText, /Data da Notificação/);
  assert.match(csvText, /14\/12\/2026/);
  assert.match(csvText, /16\/12\/2026/);

  // 8. Logout invalidates session
  const logoutRes = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: userCookie },
  });
  assert.equal(logoutRes.status, 200);
  const afterLogout = await fetch(`${baseUrl}/api/dashboard`, {
    headers: { Cookie: userCookie },
  });
  assert.equal(afterLogout.status, 401);
});

test('Supabase store: Auth Admin/Login + incident_date + sb_secret_ header compliance', async (t) => {
  const capturedAdminHeaders = [];
  const authUsers = [];
  const technicians = [];
  const notifications = [];
  let nextTechId = 1;
  let nextNotifId = 1;

  const mockSupabase = http.createServer((req, res) => {
    const url = new URL(req.url, 'http://127.0.0.1');
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf-8')) : null;
      const send = (code, data) => {
        res.writeHead(code, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify(data));
      };

      if (url.pathname.startsWith('/rest/v1/') || url.pathname.startsWith('/auth/v1/admin/')) {
        capturedAdminHeaders.push({
          apikey: req.headers.apikey,
          authorization: req.headers.authorization,
        });
      }

      if (url.pathname === '/auth/v1/admin/users' && req.method === 'GET') {
        return send(200, { users: authUsers });
      }
      if (url.pathname === '/auth/v1/admin/users' && req.method === 'POST') {
        const user = {
          id: `uid-${authUsers.length + 1}`,
          email: body.email,
          app_metadata: body.app_metadata,
          created_at: '2026-12-16T00:00:00Z',
        };
        authUsers.push({ ...user, _password: body.password });
        return send(200, { user });
      }
      if (url.pathname === '/auth/v1/token' && req.method === 'POST') {
        const found = authUsers.find((u) => u.email === body.email && u._password === body.password);
        if (!found) return send(400, { error_description: 'Invalid login credentials' });
        return send(200, {
          access_token: `access-${found.id}`,
          refresh_token: `refresh-${found.id}`,
          user: found,
        });
      }
      if (url.pathname === '/auth/v1/user' && req.method === 'GET') {
        const authHeader = String(req.headers.authorization || '');
        const token = authHeader.replace(/^Bearer\s+/i, '');
        const found = authUsers.find((u) => `access-${u.id}` === token);
        if (!found) return send(401, { msg: 'Invalid token' });
        return send(200, found);
      }
      if (url.pathname === '/rest/v1/technicians' && req.method === 'POST') {
        const row = { id: nextTechId++, ...body, created_at: '2026-12-16T00:00:00Z', updated_at: '2026-12-16T00:00:00Z' };
        technicians.push(row);
        return send(201, [row]);
      }
      if (url.pathname === '/rest/v1/vw_technicians_summary' && req.method === 'GET') {
        const idFilter = url.searchParams.get('id');
        let list = technicians.map((tech) => {
          const techNotifs = notifications.filter((n) => n.technician_id === tech.id);
          return {
            ...tech,
            notification_count: techNotifs.length,
            last_notification_date: techNotifs.length ? techNotifs[techNotifs.length - 1].notification_date : null,
          };
        });
        if (idFilter && idFilter.startsWith('eq.')) {
          list = list.filter((x) => x.id === Number(idFilter.slice(3)));
        }
        return send(200, list);
      }
      if (url.pathname === '/rest/v1/notifications' && req.method === 'POST') {
        const row = { id: nextNotifId++, ...body, created_at: '2026-12-16T00:00:00Z', updated_at: '2026-12-16T00:00:00Z' };
        notifications.push(row);
        return send(201, [row]);
      }
      if (url.pathname === '/rest/v1/vw_notifications_detailed' && req.method === 'GET') {
        const idFilter = url.searchParams.get('id');
        let list = notifications.map((n) => {
          const tech = technicians.find((x) => x.id === n.technician_id);
          const sameTech = notifications.filter((x) => x.technician_id === n.technician_id);
          return {
            ...n,
            technician_name: tech.name,
            technician_role: tech.role,
            technician_active: tech.active,
            alert_sequence: sameTech.findIndex((x) => x.id === n.id) + 1,
            technician_total_alerts: sameTech.length,
          };
        });
        if (idFilter && idFilter.startsWith('eq.')) {
          list = list.filter((x) => x.id === Number(idFilter.slice(3)));
        }
        return send(200, list);
      }

      return send(404, { message: `Not mocked: ${req.method} ${url.pathname}` });
    });
  });

  await new Promise((resolve) => mockSupabase.listen(0, '127.0.0.1', resolve));
  t.after(() => mockSupabase.close());
  const mockUrl = `http://127.0.0.1:${mockSupabase.address().port}`;

  const { server, baseUrl } = await startTestServer({
    supabaseConfig: {
      url: mockUrl,
      secretKey: 'sb_secret_test_key_123456',
      publishableKey: 'sb_publishable_test_key_123456',
    },
  });
  t.after(() => server.close());

  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Admin Supa', email: 'admin@supa.test', password: 'secretpassword' }),
  });
  assert.equal(setupRes.status, 201);
  const adminCookie = extractCookie(setupRes);

  const techRes = await fetch(`${baseUrl}/api/technicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ name: 'Ana Campo', role: 'Auxiliar' }),
  });
  assert.equal(techRes.status, 201);
  const { technician } = await techRes.json();

  const notifRes = await fetch(`${baseUrl}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      technician_id: technician.id,
      service_order_id: 'OS-777',
      incident_date: '2026-12-13',
      notification_date: '2026-12-16',
      description: 'Cabo sem identificação.',
    }),
  });
  assert.equal(notifRes.status, 201);
  const { notification } = await notifRes.json();
  assert.equal(notification.incident_date, '2026-12-13');
  assert.equal(notification.notification_date, '2026-12-16');
  assert.equal(notification.created_by_name, 'Admin Supa');
  assert.equal(notification.created_by_email, 'admin@supa.test');

  // Verify stateless cold-start session continuity (simulates a second Vercel serverless instance)
  const { server: coldServer, baseUrl: coldBaseUrl } = await startTestServer({
    supabaseConfig: {
      url: mockUrl,
      secretKey: 'sb_secret_test_key_123456',
      publishableKey: 'sb_publishable_test_key_123456',
    },
  });
  t.after(() => coldServer.close());
  const coldMe = await (await fetch(`${coldBaseUrl}/api/auth/me`, { headers: { Cookie: adminCookie } })).json();
  assert.equal(coldMe.authenticated, true);
  assert.equal(coldMe.user.email, 'admin@supa.test');
  assert.equal(coldMe.user.role, 'admin');

  assert.ok(capturedAdminHeaders.length > 0);
  for (const h of capturedAdminHeaders) {
    assert.equal(h.apikey, 'sb_secret_test_key_123456');
    assert.equal(h.authorization, undefined);
  }
});

test('RBAC: normal user cannot edit/delete technicians or delete notifications; notification professional and dates are immutable', async (t) => {
  const { server, baseUrl } = await startTestServer({ dbPath: ':memory:' });
  t.after(() => server.close());

  const json = (cookie, body, method = 'POST') => ({
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  });

  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Admin', email: 'a@isp.com.br', password: 'password123' }),
  });
  const adminCookie = extractCookie(setupRes);

  const { technician: techA } = await (
    await fetch(`${baseUrl}/api/technicians`, json(adminCookie, { name: 'Tecnico A', role: 'Técnico' }))
  ).json();
  const { technician: techB } = await (
    await fetch(`${baseUrl}/api/technicians`, json(adminCookie, { name: 'Auxiliar B', role: 'Auxiliar' }))
  ).json();

  await fetch(
    `${baseUrl}/api/admin/users`,
    json(adminCookie, { name: 'Operador', email: 'op@isp.com.br', password: 'userpass123', role: 'user' })
  );
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'op@isp.com.br', password: 'userpass123' }),
  });
  const userCookie = extractCookie(loginRes);

  // Normal user may create notifications
  const createRes = await fetch(
    `${baseUrl}/api/notifications`,
    json(userCookie, {
      technician_id: techA.id,
      service_order_id: 'OS-1',
      incident_date: '2026-12-10',
      notification_date: '2026-12-11',
      description: 'Descrição inicial do ocorrido.',
    })
  );
  assert.equal(createRes.status, 201);
  const { notification } = await createRes.json();

  // Normal user cannot change technician type or delete technicians
  const editTech = await fetch(
    `${baseUrl}/api/technicians/${techA.id}`,
    json(userCookie, { role: 'Auxiliar' }, 'PUT')
  );
  assert.equal(editTech.status, 403);
  const delTech = await fetch(`${baseUrl}/api/technicians/${techB.id}`, {
    method: 'DELETE',
    headers: { Cookie: userCookie },
  });
  assert.equal(delTech.status, 403);

  // Professional and dates are immutable (even for admin)
  for (const cookie of [userCookie, adminCookie]) {
    const swapTech = await fetch(
      `${baseUrl}/api/notifications/${notification.id}`,
      json(cookie, { technician_id: techB.id }, 'PUT')
    );
    assert.equal(swapTech.status, 403);
    const changeDate = await fetch(
      `${baseUrl}/api/notifications/${notification.id}`,
      json(cookie, { notification_date: '2026-12-20' }, 'PUT')
    );
    assert.equal(changeDate.status, 403);
    const changeIncident = await fetch(
      `${baseUrl}/api/notifications/${notification.id}`,
      json(cookie, { incident_date: '2026-12-01' }, 'PUT')
    );
    assert.equal(changeIncident.status, 403);
  }

  // Description can still be corrected, and the locked fields stay intact
  const okEdit = await fetch(
    `${baseUrl}/api/notifications/${notification.id}`,
    json(
      userCookie,
      { technician_id: techA.id, notification_date: '2026-12-11', description: 'Descrição corrigida.' },
      'PUT'
    )
  );
  assert.equal(okEdit.status, 200);
  const edited = (await okEdit.json()).notification;
  assert.equal(edited.description, 'Descrição corrigida.');
  assert.equal(edited.technician_id, techA.id);
  assert.equal(edited.notification_date, '2026-12-11');

  // Only admin can delete notifications
  const userDelete = await fetch(`${baseUrl}/api/notifications/${notification.id}`, {
    method: 'DELETE',
    headers: { Cookie: userCookie },
  });
  assert.equal(userDelete.status, 403);
  const adminDelete = await fetch(`${baseUrl}/api/notifications/${notification.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminDelete.status, 200);

  // Admin keeps full control over technicians
  const adminEditTech = await fetch(
    `${baseUrl}/api/technicians/${techA.id}`,
    json(adminCookie, { role: 'Auxiliar' }, 'PUT')
  );
  assert.equal(adminEditTech.status, 200);
});

test('Google Sheets Webhook Sync: auto-syncs create, edit, delete, and manual full_sync', async (t) => {
  const receivedPayloads = [];
  const mockWebhook = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const parsed = JSON.parse(Buffer.concat(chunks).toString('utf-8') || '{}');
      receivedPayloads.push(parsed);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true, action: parsed.action }));
    });
  });

  await new Promise((resolve) => mockWebhook.listen(0, '127.0.0.1', resolve));
  t.after(() => mockWebhook.close());
  const webhookUrl = `http://127.0.0.1:${mockWebhook.address().port}/exec`;

  const { server, baseUrl } = await startTestServer({
    dbPath: ':memory:',
    googleSheetsConfig: {
      webhookUrl,
      webhookSecret: 'laser-secret-123',
    },
  });
  t.after(() => server.close());

  const json = (cookie, body, method = 'POST') => ({
    method,
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  });

  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'Hugo', email: 'hugo@laser.com.br', password: 'password123' }),
  });
  const adminCookie = extractCookie(setupRes);

  const { technician } = await (
    await fetch(`${baseUrl}/api/technicians`, json(adminCookie, { name: 'João Fibra', role: 'Técnico' }))
  ).json();

  // 1. Creating a notification triggers upsert_notification with BR dates & secret
  const createRes = await fetch(
    `${baseUrl}/api/notifications`,
    json(adminCookie, {
      technician_id: technician.id,
      service_order_id: 'OS-9001',
      incident_date: '2026-12-22',
      notification_date: '2026-12-23',
      description: 'Cabo drop sem identificação.',
    })
  );
  assert.equal(createRes.status, 201);
  const createdBody = await createRes.json();
  assert.equal(createdBody.sheets_sync.synced, true);

  const upsertEvent = receivedPayloads.find((p) => p.action === 'upsert_notification');
  assert.ok(upsertEvent);
  assert.equal(upsertEvent.secret, 'laser-secret-123');
  assert.equal(upsertEvent.notification.service_order_id, 'OS-9001');
  assert.equal(upsertEvent.notification.incident_date_br, '22/12/2026');
  assert.equal(upsertEvent.notification.notification_date_br, '23/12/2026');
  assert.equal(upsertEvent.technicians.length, 1);

  // 2. Manual full sync endpoint works for Admin
  const syncRes = await fetch(`${baseUrl}/api/admin/google-sheets/sync`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
  });
  assert.equal(syncRes.status, 200);
  const syncBody = await syncRes.json();
  assert.equal(syncBody.notifications_synced, 1);
  assert.equal(syncBody.technicians_synced, 1);

  const fullSyncEvent = receivedPayloads.find((p) => p.action === 'full_sync');
  assert.ok(fullSyncEvent);
  assert.equal(fullSyncEvent.notifications.length, 1);

  // 3. Status endpoint reports configured=true and last_sync_at
  const statusRes = await fetch(`${baseUrl}/api/admin/google-sheets/status`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(statusRes.status, 200);
  const statusBody = await statusRes.json();
  assert.equal(statusBody.configured, true);
  assert.ok(statusBody.last_sync_at);

  // 4. Deleting a notification triggers full_sync with 0 remaining alerts
  const delRes = await fetch(`${baseUrl}/api/notifications/${createdBody.notification.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie },
  });
  assert.equal(delRes.status, 200);
  const lastPayload = receivedPayloads[receivedPayloads.length - 1];
  assert.equal(lastPayload.action, 'full_sync');
  assert.equal(lastPayload.notifications.length, 0);
});

test('Notification severity: moderado/grave validation, default, update, and CSV export', async (t) => {
  const { server, baseUrl } = await startTestServer({ dbPath: ':memory:' });
  t.after(() => server.close());

  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Admin Severity',
      email: 'sev@isp.com.br',
      password: 'password123',
    }),
  });
  assert.equal(setupRes.status, 201);
  const adminCookie = extractCookie(setupRes);

  const techRes = await fetch(`${baseUrl}/api/technicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ name: 'Lucas Campo', role: 'Técnico' }),
  });
  const { technician } = await techRes.json();

  // 1. Default severity is 'moderado' when omitted
  const defaultRes = await fetch(`${baseUrl}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      technician_id: technician.id,
      service_order_id: 'OS-MOD-1',
      incident_date: '2026-12-20',
      notification_date: '2026-12-20',
      description: 'Desvio operacional leve na instalação.',
    }),
  });
  assert.equal(defaultRes.status, 201);
  const { notification: n1 } = await defaultRes.json();
  assert.equal(n1.severity, 'moderado');

  // 2. Explicit 'grave' severity is persisted
  const graveRes = await fetch(`${baseUrl}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      technician_id: technician.id,
      service_order_id: 'OS-GRV-2',
      incident_date: '2026-12-21',
      notification_date: '2026-12-21',
      severity: 'grave',
      description: 'Atendimento sem EPI obrigatório em poste.',
    }),
  });
  assert.equal(graveRes.status, 201);
  const { notification: n2 } = await graveRes.json();
  assert.equal(n2.severity, 'grave');

  // 3. Invalid severity is rejected with 400
  const invalidRes = await fetch(`${baseUrl}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      technician_id: technician.id,
      service_order_id: 'OS-BAD-3',
      incident_date: '2026-12-21',
      notification_date: '2026-12-21',
      severity: 'critico',
      description: 'Valor inválido de gravidade.',
    }),
  });
  assert.equal(invalidRes.status, 400);

  // 4. Severity can be updated via PUT
  const updateRes = await fetch(`${baseUrl}/api/notifications/${n1.id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ severity: 'grave' }),
  });
  assert.equal(updateRes.status, 200);
  const { notification: n1Updated } = await updateRes.json();
  assert.equal(n1Updated.severity, 'grave');

  // 5. CSV export includes Gravidade column and values
  const csvRes = await fetch(`${baseUrl}/api/notifications/export`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(csvRes.status, 200);
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('Gravidade'));
  assert.ok(csvText.includes('Grave'));
});

test('Deletion requests: operator requests deletion, admin reviews (reject & approve), RBAC enforced', async (t) => {
  const { server, baseUrl } = await startTestServer({ dbPath: ':memory:' });
  t.after(() => server.close());

  // 1. Setup Admin + Operator + Technician
  const setupRes = await fetch(`${baseUrl}/api/auth/setup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Admin Chefe',
      email: 'admin-del@isp.com.br',
      password: 'password123',
    }),
  });
  assert.equal(setupRes.status, 201);
  const adminCookie = extractCookie(setupRes);

  const opCreateRes = await fetch(`${baseUrl}/api/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({
      name: 'Maria Operadora',
      email: 'operadora@isp.com.br',
      password: 'password123',
      role: 'user',
    }),
  });
  assert.equal(opCreateRes.status, 201);

  const opLoginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'operadora@isp.com.br', password: 'password123' }),
  });
  assert.equal(opLoginRes.status, 200);
  const opCookie = extractCookie(opLoginRes);

  const techRes = await fetch(`${baseUrl}/api/technicians`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ name: 'Pedro Campo', role: 'Técnico' }),
  });
  const { technician } = await techRes.json();

  // 2. Operator creates a notification by mistake
  const notifRes = await fetch(`${baseUrl}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: opCookie },
    body: JSON.stringify({
      technician_id: technician.id,
      service_order_id: 'OS-ERR-99',
      incident_date: '2026-12-22',
      notification_date: '2026-12-22',
      severity: 'moderado',
      description: 'Notificação lançada para o técnico errado.',
    }),
  });
  assert.equal(notifRes.status, 201);
  const { notification } = await notifRes.json();
  assert.equal(notification.has_pending_deletion_request, false);

  // 3. Short reason is rejected with 400
  const shortReasonRes = await fetch(`${baseUrl}/api/notifications/${notification.id}/deletion-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: opCookie },
    body: JSON.stringify({ reason: 'erro' }),
  });
  assert.equal(shortReasonRes.status, 400);

  // 4. Operator submits a valid deletion request
  const reqRes = await fetch(`${baseUrl}/api/notifications/${notification.id}/deletion-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: opCookie },
    body: JSON.stringify({ reason: 'Lancei para o técnico errado por engano.' }),
  });
  assert.equal(reqRes.status, 201);
  const { deletion_request: req1 } = await reqRes.json();
  assert.equal(req1.status, 'pending');
  assert.equal(req1.requested_by_email, 'operadora@isp.com.br');
  assert.equal(req1.service_order_id, 'OS-ERR-99');

  // 5. Duplicate pending request is rejected with 409
  const dupRes = await fetch(`${baseUrl}/api/notifications/${notification.id}/deletion-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: opCookie },
    body: JSON.stringify({ reason: 'Tentativa duplicada de exclusão.' }),
  });
  assert.equal(dupRes.status, 409);

  // 6. Notification now shows has_pending_deletion_request = true
  const checkNotifRes = await fetch(`${baseUrl}/api/notifications/${notification.id}`, {
    headers: { Cookie: opCookie },
  });
  const checkNotifBody = await checkNotifRes.json();
  assert.equal(checkNotifBody.notification.has_pending_deletion_request, true);

  // 7. Operator cannot list, approve, or reject deletion requests (403)
  const opListRes = await fetch(`${baseUrl}/api/admin/deletion-requests`, {
    headers: { Cookie: opCookie },
  });
  assert.equal(opListRes.status, 403);
  const opApproveRes = await fetch(`${baseUrl}/api/admin/deletion-requests/${req1.id}/approve`, {
    method: 'POST',
    headers: { Cookie: opCookie },
  });
  assert.equal(opApproveRes.status, 403);

  // 8. Admin lists pending deletion requests
  const adminListRes = await fetch(`${baseUrl}/api/admin/deletion-requests?status=pending`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(adminListRes.status, 200);
  const adminListBody = await adminListRes.json();
  assert.equal(adminListBody.deletion_requests.length, 1);
  assert.equal(adminListBody.deletion_requests[0].id, req1.id);

  // 9. Admin rejects request -> notification remains intact
  const rejectRes = await fetch(`${baseUrl}/api/admin/deletion-requests/${req1.id}/reject`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
  });
  assert.equal(rejectRes.status, 200);
  const afterRejectNotif = await (
    await fetch(`${baseUrl}/api/notifications/${notification.id}`, { headers: { Cookie: adminCookie } })
  ).json();
  assert.equal(afterRejectNotif.notification.id, notification.id);
  assert.equal(afterRejectNotif.notification.has_pending_deletion_request, false);

  // 10. Operator submits a second request and Admin approves -> notification is deleted
  const req2Res = await fetch(`${baseUrl}/api/notifications/${notification.id}/deletion-request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: opCookie },
    body: JSON.stringify({ reason: 'Confirmado com supervisor: técnico incorreto.' }),
  });
  assert.equal(req2Res.status, 201);
  const { deletion_request: req2 } = await req2Res.json();

  const approveRes = await fetch(`${baseUrl}/api/admin/deletion-requests/${req2.id}/approve`, {
    method: 'POST',
    headers: { Cookie: adminCookie },
  });
  assert.equal(approveRes.status, 200);
  const approveBody = await approveRes.json();
  assert.equal(approveBody.approved, true);
  assert.equal(approveBody.deleted_notification.id, notification.id);

  // Notification no longer exists
  const goneRes = await fetch(`${baseUrl}/api/notifications/${notification.id}`, {
    headers: { Cookie: adminCookie },
  });
  assert.equal(goneRes.status, 404);
});

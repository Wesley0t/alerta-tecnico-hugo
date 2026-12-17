const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { VALID_ROLES, VALID_USER_ROLES, normalizeRole, normalizeUserRole } = require('./roles');

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, key] = String(stored || '').split(':');
  if (!salt || !key) return false;
  const derived = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(key, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function createDatabase(dbPath) {
  const resolvedPath =
    dbPath ||
    process.env.DB_PATH ||
    path.join(__dirname, '..', 'data', 'database.sqlite');

  if (resolvedPath !== ':memory:') {
    fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
  }

  const db = new DatabaseSync(resolvedPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (resolvedPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS technicians (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Técnico',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      technician_id INTEGER NOT NULL,
      service_order_id TEXT NOT NULL,
      incident_date TEXT NOT NULL,
      notification_date TEXT NOT NULL,
      description TEXT NOT NULL,
      created_by_id TEXT,
      created_by_name TEXT,
      created_by_email TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (technician_id) REFERENCES technicians(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      last_sign_in_at TEXT
    );

    CREATE TABLE IF NOT EXISTS app_sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      FOREIGN KEY (user_id) REFERENCES app_users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_notifications_technician_id
      ON notifications(technician_id);
    CREATE INDEX IF NOT EXISTS idx_notifications_date
      ON notifications(notification_date DESC);
    CREATE INDEX IF NOT EXISTS idx_notifications_os_id
      ON notifications(service_order_id);
  `);

  // Safe migrations for existing SQLite files
  const techCols = db.prepare('PRAGMA table_info(technicians)').all();
  if (!techCols.some((c) => c.name === 'role')) {
    db.exec("ALTER TABLE technicians ADD COLUMN role TEXT NOT NULL DEFAULT 'Técnico';");
  }
  const notifCols = db.prepare('PRAGMA table_info(notifications)').all();
  if (!notifCols.some((c) => c.name === 'incident_date')) {
    db.exec('ALTER TABLE notifications ADD COLUMN incident_date TEXT;');
    db.exec('UPDATE notifications SET incident_date = notification_date WHERE incident_date IS NULL;');
  }
  if (!notifCols.some((c) => c.name === 'created_by_id')) {
    db.exec('ALTER TABLE notifications ADD COLUMN created_by_id TEXT;');
    db.exec('ALTER TABLE notifications ADD COLUMN created_by_name TEXT;');
    db.exec('ALTER TABLE notifications ADD COLUMN created_by_email TEXT;');
  }

  // --- Auth & Users (SQLite local implementation) ---
  function mapUser(row) {
    if (!row) return null;
    return {
      id: String(row.id),
      name: row.name,
      email: row.email,
      role: row.role === 'admin' ? 'admin' : 'user',
      created_at: row.created_at,
      last_sign_in_at: row.last_sign_in_at || null,
    };
  }

  function hasAnyUser() {
    const row = db.prepare('SELECT COUNT(*) AS cnt FROM app_users').get();
    return Number(row.cnt || 0) > 0;
  }

  function createSessionForUser(userId) {
    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = Date.now() + 7 * 24 * 60 * 60 * 1000;
    db.prepare('INSERT INTO app_sessions (token, user_id, expires_at) VALUES (?, ?, ?)').run(
      token,
      userId,
      expiresAt
    );
    db.prepare("UPDATE app_users SET last_sign_in_at = datetime('now') WHERE id = ?").run(userId);
    return token;
  }

  function registerFirstAdmin({ name, email, password }) {
    if (hasAnyUser()) {
      const err = new Error('O administrador inicial já foi configurado. Faça login normalmente.');
      err.statusCode = 409;
      throw err;
    }
    const user = createUser({ name, email, password, role: 'admin' });
    const sessionToken = createSessionForUser(user.id);
    return { sessionToken, user };
  }

  function login({ email, password }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const row = db.prepare('SELECT * FROM app_users WHERE lower(email) = ?').get(normalizedEmail);
    if (!row || !verifyPassword(password, row.password_hash)) {
      const err = new Error('E-mail ou senha inválidos.');
      err.statusCode = 401;
      throw err;
    }
    const sessionToken = createSessionForUser(row.id);
    const fresh = db.prepare('SELECT * FROM app_users WHERE id = ?').get(row.id);
    return { sessionToken, user: mapUser(fresh) };
  }

  function getSessionUser(sessionToken) {
    if (!sessionToken) return null;
    const row = db
      .prepare(`
        SELECT u.*, s.expires_at
        FROM app_sessions s
        INNER JOIN app_users u ON u.id = s.user_id
        WHERE s.token = ?
      `)
      .get(sessionToken);

    if (!row) return null;
    if (Number(row.expires_at) < Date.now()) {
      db.prepare('DELETE FROM app_sessions WHERE token = ?').run(sessionToken);
      return null;
    }
    return mapUser(row);
  }

  function getSession(sessionToken) {
    const user = getSessionUser(sessionToken);
    if (!user) return null;
    return { user, refreshedSessionToken: null };
  }

  function logout(sessionToken) {
    if (!sessionToken) return;
    db.prepare('DELETE FROM app_sessions WHERE token = ?').run(sessionToken);
  }

  function listUsers() {
    const rows = db
      .prepare('SELECT * FROM app_users ORDER BY CASE WHEN role = \'admin\' THEN 0 ELSE 1 END, name COLLATE NOCASE ASC')
      .all();
    return rows.map(mapUser);
  }

  function createUser({ name, email, password, role = 'user' }) {
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const normalizedRole = normalizeUserRole(role) || 'user';
    const existing = db.prepare('SELECT id FROM app_users WHERE lower(email) = ?').get(normalizedEmail);
    if (existing) {
      const err = new Error('Já existe um usuário cadastrado com este e-mail.');
      err.statusCode = 409;
      throw err;
    }
    const id = crypto.randomUUID();
    db.prepare(
      'INSERT INTO app_users (id, name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    ).run(id, String(name).trim(), normalizedEmail, hashPassword(password), normalizedRole);
    return mapUser(db.prepare('SELECT * FROM app_users WHERE id = ?').get(id));
  }

  function updateUser(id, { name, role, password }) {
    const existing = db.prepare('SELECT * FROM app_users WHERE id = ?').get(String(id));
    if (!existing) return null;

    const nextName = name !== undefined ? String(name).trim() : existing.name;
    const nextRole = role !== undefined ? normalizeUserRole(role) || existing.role : existing.role;
    const nextHash = password ? hashPassword(password) : existing.password_hash;

    db.prepare('UPDATE app_users SET name = ?, role = ?, password_hash = ? WHERE id = ?').run(
      nextName,
      nextRole,
      nextHash,
      String(id)
    );
    return mapUser(db.prepare('SELECT * FROM app_users WHERE id = ?').get(String(id)));
  }

  function deleteUser(id) {
    const existing = db.prepare('SELECT * FROM app_users WHERE id = ?').get(String(id));
    if (!existing) return null;
    db.prepare('DELETE FROM app_users WHERE id = ?').run(String(id));
    return mapUser(existing);
  }

  // --- Technicians ---
  function listTechnicians({ includeInactive = true, search = '' } = {}) {
    const conditions = [];
    const params = [];

    if (!includeInactive) {
      conditions.push('t.active = 1');
    }

    if (search.trim()) {
      const like = `%${search.trim()}%`;
      conditions.push('(t.name LIKE ? OR t.role LIKE ?)');
      params.push(like, like);
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const stmt = db.prepare(`
      SELECT
        t.id,
        t.name,
        t.role,
        t.active,
        t.created_at,
        COUNT(n.id) AS notification_count,
        MAX(n.notification_date) AS last_notification_date
      FROM technicians t
      LEFT JOIN notifications n ON n.technician_id = t.id
      ${whereClause}
      GROUP BY t.id
      ORDER BY t.active DESC, notification_count DESC, t.name COLLATE NOCASE ASC
    `);

    return stmt.all(...params).map((row) => ({
      ...row,
      role: row.role || 'Técnico',
      active: Boolean(row.active),
      notification_count: Number(row.notification_count || 0),
    }));
  }

  function getTechnicianById(id) {
    const stmt = db.prepare(`
      SELECT
        t.id,
        t.name,
        t.role,
        t.active,
        t.created_at,
        COUNT(n.id) AS notification_count,
        MAX(n.notification_date) AS last_notification_date
      FROM technicians t
      LEFT JOIN notifications n ON n.technician_id = t.id
      WHERE t.id = ?
      GROUP BY t.id
    `);

    const row = stmt.get(id);
    if (!row) return null;
    return {
      ...row,
      role: row.role || 'Técnico',
      active: Boolean(row.active),
      notification_count: Number(row.notification_count || 0),
    };
  }

  function createTechnician({ name, role = 'Técnico', active = true }) {
    const normalizedRole = normalizeRole(role) || 'Técnico';
    const stmt = db.prepare(`
      INSERT INTO technicians (name, role, active)
      VALUES (?, ?, ?)
    `);
    const result = stmt.run(name.trim(), normalizedRole, active ? 1 : 0);
    return getTechnicianById(Number(result.lastInsertRowid));
  }

  function updateTechnician(id, { name, role, active }) {
    const existing = getTechnicianById(id);
    if (!existing) return null;

    const nextName = name !== undefined ? String(name).trim() : existing.name;
    const nextRole = role !== undefined ? normalizeRole(role) || existing.role : existing.role;
    const nextActive = active !== undefined ? (active ? 1 : 0) : (existing.active ? 1 : 0);

    const stmt = db.prepare(`
      UPDATE technicians
      SET name = ?, role = ?, active = ?
      WHERE id = ?
    `);
    stmt.run(nextName, nextRole, nextActive, id);
    return getTechnicianById(id);
  }

  function deleteTechnician(id) {
    const existing = getTechnicianById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM technicians WHERE id = ?').run(id);
    return existing;
  }

  // --- Notifications ---
  function listNotifications({ technicianId = null, search = '', dateFrom = '', dateTo = '' } = {}) {
    const conditions = [];
    const params = [];

    if (technicianId !== null && technicianId !== '' && !Number.isNaN(Number(technicianId))) {
      conditions.push('n.technician_id = ?');
      params.push(Number(technicianId));
    }

    if (search.trim()) {
      const like = `%${search.trim()}%`;
      conditions.push('(t.name LIKE ? OR t.role LIKE ? OR n.service_order_id LIKE ? OR n.description LIKE ?)');
      params.push(like, like, like, like);
    }

    if (dateFrom.trim()) {
      conditions.push('n.notification_date >= ?');
      params.push(dateFrom.trim());
    }

    if (dateTo.trim()) {
      conditions.push('n.notification_date <= ?');
      params.push(dateTo.trim());
    }

    const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const stmt = db.prepare(`
      SELECT
        n.id,
        n.technician_id,
        t.name AS technician_name,
        t.role AS technician_role,
        t.active AS technician_active,
        n.service_order_id,
        COALESCE(n.incident_date, n.notification_date) AS incident_date,
        n.notification_date,
        n.description,
        n.created_by_id,
        n.created_by_name,
        n.created_by_email,
        n.created_at,
        n.updated_at,
        (
          SELECT COUNT(*)
          FROM notifications n2
          WHERE n2.technician_id = n.technician_id
            AND (
              n2.notification_date < n.notification_date
              OR (n2.notification_date = n.notification_date AND n2.id <= n.id)
            )
        ) AS alert_sequence,
        (
          SELECT COUNT(*)
          FROM notifications n3
          WHERE n3.technician_id = n.technician_id
        ) AS technician_total_alerts
      FROM notifications n
      INNER JOIN technicians t ON t.id = n.technician_id
      ${whereClause}
      ORDER BY n.notification_date DESC, n.id DESC
    `);

    return stmt.all(...params).map((row) => ({
      ...row,
      technician_role: row.technician_role || 'Técnico',
      technician_active: Boolean(row.technician_active),
      alert_sequence: Number(row.alert_sequence || 0),
      technician_total_alerts: Number(row.technician_total_alerts || 0),
    }));
  }

  function getNotificationById(id) {
    const stmt = db.prepare(`
      SELECT
        n.id,
        n.technician_id,
        t.name AS technician_name,
        t.role AS technician_role,
        t.active AS technician_active,
        n.service_order_id,
        COALESCE(n.incident_date, n.notification_date) AS incident_date,
        n.notification_date,
        n.description,
        n.created_by_id,
        n.created_by_name,
        n.created_by_email,
        n.created_at,
        n.updated_at,
        (
          SELECT COUNT(*)
          FROM notifications n2
          WHERE n2.technician_id = n.technician_id
            AND (
              n2.notification_date < n.notification_date
              OR (n2.notification_date = n.notification_date AND n2.id <= n.id)
            )
        ) AS alert_sequence,
        (
          SELECT COUNT(*)
          FROM notifications n3
          WHERE n3.technician_id = n.technician_id
        ) AS technician_total_alerts
      FROM notifications n
      INNER JOIN technicians t ON t.id = n.technician_id
      WHERE n.id = ?
    `);

    const row = stmt.get(id);
    if (!row) return null;
    return {
      ...row,
      technician_role: row.technician_role || 'Técnico',
      technician_active: Boolean(row.technician_active),
      alert_sequence: Number(row.alert_sequence || 0),
      technician_total_alerts: Number(row.technician_total_alerts || 0),
    };
  }

  function createNotification({
    technician_id,
    service_order_id,
    incident_date,
    notification_date,
    description,
    created_by_id = null,
    created_by_name = null,
    created_by_email = null,
  }) {
    const tech = getTechnicianById(Number(technician_id));
    if (!tech) return { error: 'NOT_FOUND_TECH' };

    const safeNotificationDate = String(notification_date).trim();
    const safeIncidentDate = String(incident_date || safeNotificationDate).trim();

    const stmt = db.prepare(`
      INSERT INTO notifications (
        technician_id, service_order_id, incident_date, notification_date, description,
        created_by_id, created_by_name, created_by_email
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
      Number(technician_id),
      String(service_order_id).trim(),
      safeIncidentDate,
      safeNotificationDate,
      String(description).trim(),
      created_by_id ? String(created_by_id) : null,
      created_by_name ? String(created_by_name).trim() : null,
      created_by_email ? String(created_by_email).trim() : null
    );
    return { data: getNotificationById(Number(result.lastInsertRowid)) };
  }

  function updateNotification(
    id,
    { technician_id, service_order_id, incident_date, notification_date, description }
  ) {
    const existing = getNotificationById(id);
    if (!existing) return { error: 'NOT_FOUND' };

    const nextTechId = technician_id !== undefined ? Number(technician_id) : existing.technician_id;
    const tech = getTechnicianById(nextTechId);
    if (!tech) return { error: 'NOT_FOUND_TECH' };

    const nextOsId =
      service_order_id !== undefined ? String(service_order_id).trim() : existing.service_order_id;
    const nextIncidentDate =
      incident_date !== undefined ? String(incident_date).trim() : existing.incident_date;
    const nextNotifDate =
      notification_date !== undefined ? String(notification_date).trim() : existing.notification_date;
    const nextDesc =
      description !== undefined ? String(description).trim() : existing.description;

    const stmt = db.prepare(`
      UPDATE notifications
      SET technician_id = ?,
          service_order_id = ?,
          incident_date = ?,
          notification_date = ?,
          description = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `);
    stmt.run(nextTechId, nextOsId, nextIncidentDate, nextNotifDate, nextDesc, id);
    return { data: getNotificationById(id) };
  }

  function deleteNotification(id) {
    const existing = getNotificationById(id);
    if (!existing) return null;
    db.prepare('DELETE FROM notifications WHERE id = ?').run(id);
    return existing;
  }

  function getDashboardSummary() {
    const totals = db
      .prepare(`
        SELECT
          (SELECT COUNT(*) FROM technicians) AS total_technicians,
          (SELECT COUNT(*) FROM technicians WHERE active = 1) AS active_technicians,
          (SELECT COUNT(*) FROM notifications) AS total_notifications,
          (
            SELECT COUNT(*)
            FROM notifications
            WHERE notification_date >= date('now', 'localtime', '-7 days')
          ) AS notifications_last_7_days,
          (
            SELECT COUNT(DISTINCT technician_id)
            FROM notifications
          ) AS technicians_with_alerts
      `)
      .get();

    const topTechnician = db
      .prepare(`
        SELECT t.id, t.name, t.role, COUNT(n.id) AS notification_count
        FROM technicians t
        INNER JOIN notifications n ON n.technician_id = t.id
        GROUP BY t.id
        ORDER BY notification_count DESC, MAX(n.notification_date) DESC
        LIMIT 1
      `)
      .get();

    return {
      total_technicians: Number(totals.total_technicians || 0),
      active_technicians: Number(totals.active_technicians || 0),
      total_notifications: Number(totals.total_notifications || 0),
      notifications_last_7_days: Number(totals.notifications_last_7_days || 0),
      technicians_with_alerts: Number(totals.technicians_with_alerts || 0),
      top_technician: topTechnician
        ? {
            id: topTechnician.id,
            name: topTechnician.name,
            role: topTechnician.role || 'Técnico',
            notification_count: Number(topTechnician.notification_count || 0),
          }
        : null,
    };
  }

  function close() {
    db.close();
  }

  return {
    driver: 'sqlite',
    db,
    hasAnyUser,
    registerFirstAdmin,
    login,
    getSessionUser,
    getSession,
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

module.exports = { createDatabase, VALID_ROLES, VALID_USER_ROLES, normalizeRole, normalizeUserRole };

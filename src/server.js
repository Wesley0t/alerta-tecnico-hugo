const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { loadEnv } = require('./env');
const { createDatabase } = require('./db');
const { createSupabaseStore } = require('./supabaseStore');
const { createApiHandler } = require('./router');
const { createGoogleSheetsSync } = require('./googleSheetsSync');

const PUBLIC_DIR = path.join(__dirname, '..', 'public');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function resolveStore({ dbPath, supabaseConfig } = {}) {
  if (supabaseConfig) {
    return createSupabaseStore(supabaseConfig);
  }
  if (dbPath) {
    return createDatabase(dbPath);
  }

  const client = String(process.env.DB_CLIENT || '').trim().toLowerCase();
  const supaUrl = process.env.SUPABASE_URL || '';
  const supaSecret = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const supaPublishable = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  const sessionSecret = process.env.SESSION_SECRET || '';

  if (client === 'supabase' || (!client && supaUrl && supaSecret)) {
    return createSupabaseStore({
      url: supaUrl,
      secretKey: supaSecret,
      publishableKey: supaPublishable,
      sessionSecret,
    });
  }

  return createDatabase();
}

function createAppServer({ dbPath, supabaseConfig, googleSheetsConfig } = {}) {
  const store = resolveStore({ dbPath, supabaseConfig });
  const sheetsSync = createGoogleSheetsSync(googleSheetsConfig);
  const handleApi = createApiHandler(store, { sheetsSync });

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    if (url.pathname.startsWith('/api/')) {
      return handleApi(req, res, url);
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Method Not Allowed');
    }

    const requested = url.pathname === '/' ? '/index.html' : url.pathname;
    const normalized = path.normalize(requested).replace(/^(\.\.(\/|\\|$))+/, '');
    const filePath = path.join(PUBLIC_DIR, normalized);

    if (!filePath.startsWith(PUBLIC_DIR)) {
      res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Forbidden');
    }

    let targetPath = filePath;
    if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
      targetPath = path.join(PUBLIC_DIR, 'index.html');
    }

    const ext = path.extname(targetPath);
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    fs.readFile(targetPath, (err, content) => {
      if (err) {
        res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Erro ao carregar arquivo estático.');
      }
      const headers = {
        'Content-Type': contentType,
        'Cache-Control': 'no-cache',
      };
      if (normalized === '/sw.js') {
        headers['Service-Worker-Allowed'] = '/';
      }
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : content);
    });
  });

  server.on('close', () => {
    store.close();
  });

  return { server, store };
}

if (require.main === module) {
  loadEnv();
  const PORT = Number(process.env.PORT || 3000);
  const HOST = process.env.HOST || '127.0.0.1';
  const { server, store } = createAppServer();

  server.listen(PORT, HOST, () => {
    const storageLabel = store.driver === 'supabase' ? 'Supabase (BD-Alerta-Tecnico)' : 'SQLite local';
    console.log(`Painel de Notificações rodando em http://${HOST}:${PORT} [Banco: ${storageLabel}]`);
  });
}

module.exports = { createAppServer };

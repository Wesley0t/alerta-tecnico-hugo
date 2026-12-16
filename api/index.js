const { createSupabaseStore } = require('../src/supabaseStore');
const { createApiHandler } = require('../src/router');

let cachedHandler = null;

function getHandler() {
  if (cachedHandler) return cachedHandler;

  const url = process.env.SUPABASE_URL || '';
  const secretKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY || '';
  const sessionSecret = process.env.SESSION_SECRET || '';

  if (!url || !secretKey) {
    return null;
  }

  const store = createSupabaseStore({ url, secretKey, publishableKey, sessionSecret });
  cachedHandler = createApiHandler(store);
  return cachedHandler;
}

module.exports = async function handler(req, res) {
  const apiHandler = getHandler();
  if (!apiHandler) {
    res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(
      JSON.stringify({
        error:
          'Variáveis SUPABASE_URL e SUPABASE_SECRET_KEY não configuradas no ambiente da Vercel.',
      })
    );
    return;
  }

  const proto = req.headers['x-forwarded-proto'] || 'https';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost';
  const parsedUrl = new URL(req.url, `${proto}://${host}`);
  return apiHandler(req, res, parsedUrl);
};

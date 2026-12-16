const VALID_ROLES = ['Técnico', 'Auxiliar'];
const VALID_USER_ROLES = ['admin', 'user'];

function normalizeRole(role) {
  const cleaned = String(role || '').trim().toLowerCase();
  if (cleaned === 'auxiliar') return 'Auxiliar';
  if (cleaned === 'técnico' || cleaned === 'tecnico') return 'Técnico';
  return null;
}

function normalizeUserRole(role) {
  const cleaned = String(role || '').trim().toLowerCase();
  if (cleaned === 'admin' || cleaned === 'administrador') return 'admin';
  if (cleaned === 'user' || cleaned === 'usuario' || cleaned === 'usuário') return 'user';
  return null;
}

module.exports = { VALID_ROLES, VALID_USER_ROLES, normalizeRole, normalizeUserRole };

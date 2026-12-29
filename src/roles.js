const VALID_ROLES = ['Técnico', 'Auxiliar'];
const VALID_USER_ROLES = ['admin', 'user'];
const VALID_SEVERITIES = ['moderado', 'grave'];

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

function normalizeSeverity(severity) {
  const cleaned = String(severity || '').trim().toLowerCase();
  if (cleaned === 'moderado' || cleaned === 'moderada') return 'moderado';
  if (cleaned === 'grave') return 'grave';
  return null;
}

function severityLabel(severity) {
  return normalizeSeverity(severity) === 'grave' ? 'Grave' : 'Moderado';
}

module.exports = {
  VALID_ROLES,
  VALID_USER_ROLES,
  VALID_SEVERITIES,
  normalizeRole,
  normalizeUserRole,
  normalizeSeverity,
  severityLabel,
};

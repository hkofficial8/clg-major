const DEV_ADMIN_EMAIL = 'dev@spendflow.local';

function toSetFromCsv(value) {
  if (!value || typeof value !== 'string') return new Set();
  return new Set(
    value
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
  );
}

function getAdminEmailSet() {
  const explicit = toSetFromCsv(process.env.ADMIN_EMAILS);
  const allowlist = toSetFromCsv(process.env.ADMIN_EMAIL_ALLOWLIST);
  explicit.forEach((email) => allowlist.add(email));
  allowlist.add(DEV_ADMIN_EMAIL);
  return allowlist;
}

function isAdminUser(user = {}) {
  const role = user.role || user.auth_role || user.app_role;
  if (typeof role === 'string' && role.toLowerCase() === 'admin') {
    return true;
  }
  const email = (user.email || '').toLowerCase();
  if (!email) return false;
  return getAdminEmailSet().has(email);
}

module.exports = { isAdminUser };

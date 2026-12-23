import { PERMISSIONS } from '../config/roles.js';

export function can(user, permission) {
  if (!user) return false;
  const allowed = PERMISSIONS[permission];
  if (!allowed) return false;
  return allowed.includes(user.role) && user.accountStatus === 'active';
}
export function isAdmin(user) {
  return Boolean(user && ['super_admin', 'admin'].includes(user.role) && user.accountStatus === 'active');
}
export function canAccessOrg(user, organizationId) {
  if (!user) return false;
  if (isAdmin(user)) return true;
  return Boolean(organizationId && user.organizationId === organizationId);
}
export function filterByOrg(records, user, orgField = 'organizationId') {
  if (isAdmin(user)) return records;
  return records.filter(r => r[orgField] === user.organizationId);
}
export function assertPermission(user, permission) {
  if (!can(user, permission)) {
    const err = new Error(`Permission denied: ${permission}`);
    err.code = 'PERMISSION_DENIED';
    throw err;
  }
}

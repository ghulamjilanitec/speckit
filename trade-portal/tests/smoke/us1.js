import { AuthService } from '../../js/services/auth-service.js';
import { DataService } from '../../js/services/db-service.js';
import { AuditService } from '../../js/services/audit-service.js';
import { can, isAdmin, canAccessOrg, assertPermission } from '../../js/utils/permissions.js';
import { email, password, ntn, cnic } from '../../js/utils/validators.js';

export default async function run({ assert, appConfig }) {
  const importer = await DataService.getById('users', 'u_importer');
  const exporter = await DataService.getById('users', 'u_exporter');
  const admin = await DataService.getById('users', 'u_admin');

  // Validation constraints (data-model.md User.*, Organization.*)
  assert.equal(email('bad-email'), 'Valid email is required', 'invalid email rejected');
  assert.equal(password('short'), 'Password must be at least 8 characters', 'short password rejected');
  assert.equal(ntn('1234'), 'NTN must be formatted like 1234567-8', 'invalid NTN rejected');
  assert.equal(cnic('12345'), 'CNIC must be formatted like 35201-1234567-1', 'invalid CNIC rejected');

  // Register & login (AuthService)
  const created = await AuthService.register({
    displayName: 'Test Trader', email: 'new.trader@example.com',
    password: appConfig.demoPassword, role: 'importer',
    organization: { name: 'Test Imports', ntn: '7654321-0', address: '1 Test Rd', city: 'Karachi', contactPhone: '+92-300-0000000' }
  });
  assert.equal(created.role, 'importer', 'registered role persisted');
  assert.ok(created.organizationId, 'registered user bound to created organization');
  const loggedIn = await AuthService.login('new.trader@example.com', appConfig.demoPassword);
  assert.equal(loggedIn.id, created.id, 'login returns matching user');
  await assert.throws(() => AuthService.login('new.trader@example.com', 'WrongPass1'), 'wrong password rejected');
  await AuthService.logout();

  // RBAC & org isolation
  assert.ok(can(admin, 'admin_panel'), 'admin can access admin panel');
  assert.ok(!can(importer, 'admin_panel'), 'importer denied admin panel');
  assert.ok(can(importer, 'create_declaration'), 'importer can create declarations');
  assert.ok(!can(importer, 'generate_challan'), 'importer denied challan generation');
  assert.ok(isAdmin(admin) && !isAdmin(importer), 'isAdmin distinguishes roles');
  assert.ok(canAccessOrg(importer, 'org_harbor'), 'importer can access own org');
  assert.ok(!canAccessOrg(importer, 'org_crescent'), 'importer cannot access other org');
  assert.ok(canAccessOrg(admin, 'org_crescent'), 'admin can access any org');
  await assert.throws(() => assertPermission(exporter, 'manage_users'), 'non-admin manage_users denied');

  // Denied route audit logging
  await AuditService.log({
    actor: importer, action: 'ROUTE_ACCESS_DENIED', entityType: 'page', entityId: 'admin.html',
    summary: 'Denied access to admin.html', outcome: 'denied'
  });
  const denied = await DataService.queryAll('auditLogs', [{ field: 'outcome', op: '==', value: 'denied' }]);
  assert.ok(denied.length >= 1, 'denied access attempt logged');
}

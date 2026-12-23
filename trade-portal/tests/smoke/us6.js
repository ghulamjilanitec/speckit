import { DataService } from '../../js/services/db-service.js';
import {
  createAssessment, reviewDeclarationStatus, updateUserRoleStatus,
  updateOrganization, createOrganization
} from '../../js/modules/admin.js';
import { createTicket, resolveTicket, listTickets } from '../../js/modules/support.js';

export default async function run({ assert }) {
  const admin = await DataService.getById('users', 'u_admin');
  const importer = await DataService.getById('users', 'u_importer');
  const finance = await DataService.getById('users', 'u_finance');

  // Assessment on a submitted GD with a document request
  const assessment = await createAssessment('decl_1005', {
    status: 'docs_requested', notes: 'Provide packing list', requestedDocuments: ['packing_list'],
    hsCodeVerified: false, valueVerified: false, decisionReason: 'Packing list missing'
  }, admin);
  assert.equal(assessment.status, 'docs_requested', 'assessment recorded');
  assert.equal((await DataService.getById('declarations', 'decl_1005')).status, 'documents_under_review', 'declaration moved to documents under review');
  assert.ok((await DataService.queryAll('notifications', [])).some(n => n.entityId === assessment.id && n.type === 'docs_requested'), 'document request notification emitted');
  await assert.throws(() => createAssessment('decl_1005', { status: 'approved', notes: 'x' }, importer), 'non-assessor denied assessment');

  // Authorized status decisions following canonical transitions with audit trail
  for (const next of ['assessment_in_progress', 'challan_generated', 'payment_received', 'customs_review']) {
    await reviewDeclarationStatus('decl_1005', { status: next }, admin);
  }
  const approved = await reviewDeclarationStatus('decl_1005', { status: 'approved' }, admin);
  assert.equal(approved.status, 'approved', 'authorized approval transition');
  assert.ok(approved.approvedAt, 'approval timestamp recorded');
  const released = await reviewDeclarationStatus('decl_1005', { status: 'released' }, admin);
  assert.equal(released.status, 'released', 'authorized release transition');
  const approvalLogs = await DataService.queryAll('auditLogs', [{ field: 'action', op: '==', value: 'DECLARATION_APPROVED' }]);
  assert.ok(approvalLogs.some(l => l.entityId === 'decl_1005'), 'approval audit log written');

  // Admin user/company management & denied non-admin action
  await assert.throws(() => updateUserRoleStatus('u_importer', { accountStatus: 'suspended' }, finance), 'non-admin user management denied');
  const userUpdate = await updateUserRoleStatus('u_importer', { accountStatus: 'suspended' }, admin);
  assert.equal(userUpdate.accountStatus, 'suspended', 'admin suspended user');
  const userLogs = await DataService.queryAll('auditLogs', [{ field: 'action', op: '==', value: 'USER_UPDATED' }]);
  assert.ok(userLogs.some(l => l.entityId === 'u_importer' && l.before?.accountStatus === 'active'), 'immutable user change audit with before/after');
  await updateUserRoleStatus('u_importer', { accountStatus: 'active' }, admin);

  const newOrg = await createOrganization({ name: 'Demo Test Traders', ntn: '9999999-9', city: 'Islamabad', address: '1 Demo St', contactEmail: 'demo@tradeport.example', contactPhone: '+92-51-5550000', type: 'both' }, admin);
  assert.equal(newOrg.status, 'active', 'admin created organization');
  await assert.throws(() => updateOrganization('org_harbor', { ntn: 'bad' }, admin), 'invalid NTN rejected');
  const orgUpdate = await updateOrganization('org_harbor', { status: 'active' }, admin);
  assert.equal(orgUpdate.name, 'Harborline Imports (Pvt.) Ltd.', 'organization updated');

  // Support ticket lifecycle
  const ticket = await createTicket({ category: 'Declaration', subject: 'Test ticket', description: 'Need clarification', priority: 'high' }, importer);
  assert.equal(ticket.status, 'open', 'ticket starts open');
  assert.ok(/^TKT-\d{4}-\d{6}$/.test(ticket.ticketNumber), 'unique TKT reference format');
  await assert.throws(() => resolveTicket(ticket.id, { status: 'resolved', resolutionNote: 'Done' }, importer), 'non-admin ticket resolution denied');
  const resolved = await resolveTicket(ticket.id, { status: 'resolved', assignedTo: admin.id, resolutionNote: 'Explained in demo' }, admin);
  assert.equal(resolved.status, 'resolved', 'admin resolved ticket');
  assert.ok(resolved.resolutionNote, 'resolution note recorded');
  assert.ok((await listTickets(importer, {})).some(t => t.id === ticket.id), 'ticket visible to owner org');
}

import { DataService } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { transitionDeclarationStatus } from './declarations.js';
import { ENUMS, APP_CONFIG, DECLARATION_TRANSITIONS } from '../config/app.config.js';
import { ROLE_LABELS } from '../config/roles.js';
import { assertPermission, can, canAccessOrg, filterByOrg } from '../utils/permissions.js';
import { generateReference, uid } from '../utils/id.js';
import { ntn as checkNtn, email as checkEmail, required } from '../utils/validators.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { badge, date, dateTime, label, money } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { openModal, confirmDialog } from '../components/modal.js';
import { demoStorage } from '../services/demo-data-service.js';

const STATUS_PERMISSION = {
  documents_under_review: 'assess_declaration',
  assessment_in_progress: 'assess_declaration',
  flagged: 'assess_declaration',
  rejected: 'assess_declaration',
  challan_generated: 'generate_challan',
  payment_received: 'record_payment',
  customs_review: 'approve_declaration',
  approved: 'approve_declaration',
  released: 'approve_declaration'
};
const STATUS_AUDIT_ACTION = {
  documents_under_review: 'DOCUMENTS_UNDER_REVIEW',
  assessment_in_progress: 'ASSESSMENT_STARTED',
  flagged: 'DECLARATION_FLAGGED',
  rejected: 'DECLARATION_REJECTED',
  challan_generated: 'CHALLAN_GENERATED',
  payment_received: 'DECLARATION_PAYMENT_RECEIVED',
  customs_review: 'CUSTOMS_REVIEW_STARTED',
  approved: 'DECLARATION_APPROVED',
  released: 'DECLARATION_RELEASED'
};

function assertOrg(actor, organizationId) {
  if (!canAccessOrg(actor, organizationId)) {
    throw Object.assign(new Error('Access denied: record belongs to another organization'), { code: 'PERMISSION_DENIED' });
  }
}

export async function createAssessment(declarationId, fields, actor) {
  assertPermission(actor, 'assess_declaration');
  const decl = await DataService.getById('declarations', declarationId);
  if (!decl) throw Object.assign(new Error('Declaration not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, decl.organizationId);
  if (!ENUMS.AssessmentStatus.includes(fields.status)) {
    throw Object.assign(new Error('Invalid assessment status'), { code: 'VALIDATION_FAILED' });
  }
  const requestedDocuments = Array.isArray(fields.requestedDocuments) ? fields.requestedDocuments : [];
  const record = await DataService.create('assessments', {
    id: uid('asm'),
    declarationId,
    organizationId: decl.organizationId,
    assessorId: actor.id,
    status: fields.status,
    notes: String(fields.notes || '').trim(),
    requestedDocuments,
    hsCodeVerified: Boolean(fields.hsCodeVerified),
    valueVerified: Boolean(fields.valueVerified),
    decisionReason: String(fields.decisionReason || '').trim()
  }, { actorId: actor?.id });

  if (requestedDocuments.length) {
    await Notifications.notifyOrg(decl.organizationId, {
      type: 'docs_requested', title: 'Supporting documents requested',
      message: `${decl.gdNumber}: provide ${requestedDocuments.join(', ')}. ${fields.notes || ''}`.trim(),
      entityType: 'assessment', entityId: record.id
    });
  }
  const target = fields.status === 'docs_requested' ? 'documents_under_review'
    : fields.status === 'in_review' ? 'assessment_in_progress'
    : ['approved', 'flagged', 'rejected'].includes(fields.status) && DECLARATION_TRANSITIONS[decl.status]?.includes(fields.status)
      ? fields.status : null;
  if (target) {
    await transitionDeclarationStatus(decl.id, target, actor,
      target === 'rejected' ? { rejectionReason: fields.decisionReason || fields.notes || 'Rejected during assessment' } : {},
      'ASSESSMENT_DECISION');
  }
  await AuditService.log({
    actor, action: 'ASSESSMENT_RECORDED', entityType: 'assessment', entityId: record.id,
    summary: `Assessment ${fields.status} for ${decl.gdNumber}`, organizationId: decl.organizationId,
    after: { status: fields.status, requestedDocuments }
  });
  return record;
}

export async function reviewDeclarationStatus(declarationId, { status, reason = '' }, actor) {
  const permission = STATUS_PERMISSION[status];
  if (!permission) throw Object.assign(new Error('Unsupported target status'), { code: 'VALIDATION_FAILED' });
  assertPermission(actor, permission);
  const extra = {};
  if (status === 'approved') extra.approvedAt = new Date().toISOString();
  if (status === 'rejected') extra.rejectionReason = reason || 'Rejected by authorized reviewer';
  const updated = await transitionDeclarationStatus(declarationId, status, actor, extra, STATUS_AUDIT_ACTION[status]);
  await Notifications.notifyOrg(updated.organizationId, {
    type: 'declaration_update', title: `Declaration ${label(status)}`,
    message: `${updated.gdNumber} is now ${label(status)}.`,
    entityType: 'declaration', entityId: declarationId
  });
  return updated;
}

export async function createOrganization(payload, actor) {
  assertPermission(actor, 'manage_organizations');
  const errors = {};
  for (const key of ['name', 'address', 'city', 'contactEmail', 'contactPhone']) {
    const m = required(payload[key], key);
    if (m) errors[key] = m;
  }
  if (checkNtn(payload.ntn)) errors.ntn = checkNtn(payload.ntn);
  if (checkEmail(payload.contactEmail)) errors.contactEmail = checkEmail(payload.contactEmail);
  if (Object.keys(errors).length) throw Object.assign(new Error('Invalid organization details'), { code: 'VALIDATION_FAILED', errors });
  const record = await DataService.create('organizations', {
    id: uid('org'),
    name: String(payload.name).trim(),
    ntn: String(payload.ntn).trim(),
    type: ENUMS.OrgType.includes(payload.type) ? payload.type : 'both',
    address: String(payload.address).trim(),
    city: String(payload.city).trim(),
    contactEmail: String(payload.contactEmail).trim(),
    contactPhone: String(payload.contactPhone).trim(),
    authorizedRepresentatives: Array.isArray(payload.authorizedRepresentatives) ? payload.authorizedRepresentatives : [],
    status: 'active'
  }, { actorId: actor?.id });
  await AuditService.log({
    actor, action: 'ORGANIZATION_CREATED', entityType: 'organization', entityId: record.id,
    summary: `Created organization ${record.name}`, organizationId: record.id,
    after: { name: record.name, ntn: record.ntn }
  });
  return record;
}

export async function updateOrganization(id, patch, actor) {
  assertPermission(actor, 'manage_organizations');
  const org = await DataService.getById('organizations', id);
  if (!org) throw Object.assign(new Error('Organization not found'), { code: 'NOT_FOUND' });
  if (patch.ntn !== undefined && checkNtn(patch.ntn)) {
    throw Object.assign(new Error(checkNtn(patch.ntn)), { code: 'VALIDATION_FAILED' });
  }
  if (patch.status && !['active', 'suspended'].includes(patch.status)) {
    throw Object.assign(new Error('Invalid organization status'), { code: 'VALIDATION_FAILED' });
  }
  if (patch.type && !ENUMS.OrgType.includes(patch.type)) {
    throw Object.assign(new Error('Invalid organization type'), { code: 'VALIDATION_FAILED' });
  }
  const updated = await DataService.update('organizations', id, patch, { actorId: actor?.id });
  await AuditService.log({
    actor, action: 'ORGANIZATION_UPDATED', entityType: 'organization', entityId: id,
    summary: `Updated organization ${org.name}`, organizationId: id,
    before: { status: org.status, ntn: org.ntn }, after: { status: updated.status, ntn: updated.ntn }
  });
  return updated;
}

export async function updateUserRoleStatus(id, { role, accountStatus, organizationId }, actor) {
  assertPermission(actor, 'manage_users');
  const user = await DataService.getById('users', id);
  if (!user) throw Object.assign(new Error('User not found'), { code: 'NOT_FOUND' });
  if (role && !ENUMS.Role.includes(role)) throw Object.assign(new Error('Invalid role'), { code: 'VALIDATION_FAILED' });
  if (accountStatus && !ENUMS.AccountStatus.includes(accountStatus)) throw Object.assign(new Error('Invalid account status'), { code: 'VALIDATION_FAILED' });
  if (organizationId) {
    const org = await DataService.getById('organizations', organizationId);
    if (!org) throw Object.assign(new Error('Organization not found'), { code: 'NOT_FOUND' });
  }
  const patch = {};
  if (role) patch.role = role;
  if (accountStatus) patch.accountStatus = accountStatus;
  if (organizationId) patch.organizationId = organizationId;
  const updated = await DataService.update('users', id, patch, { actorId: actor?.id });
  await AuditService.log({
    actor, action: 'USER_UPDATED', entityType: 'user', entityId: id,
    summary: `Updated ${user.displayName} (${JSON.stringify(patch)})`, organizationId: updated.organizationId,
    before: { role: user.role, accountStatus: user.accountStatus, organizationId: user.organizationId },
    after: { role: updated.role, accountStatus: updated.accountStatus, organizationId: updated.organizationId }
  });
  return updated;
}

/* ----------------------------- Admin Page ----------------------------- */

export async function initAdminPage(user) {
  const [users, orgs, declarations, challans, payments, assessments, lpcos, docs, tickets, auditLogs] = await Promise.all([
    DataService.queryAll('users', []), DataService.queryAll('organizations', []),
    DataService.queryAll('declarations', []), DataService.queryAll('challans', []),
    DataService.queryAll('payments', []), DataService.queryAll('assessments', []),
    DataService.queryAll('lpcoApplications', []), DataService.queryAll('documents', []),
    DataService.queryAll('supportTickets', []), DataService.queryAll('auditLogs', [])
  ]);
  const tabs = [
    ['overview', 'Overview'], ['review', 'Declaration Review'], ['users', 'Users & Companies'],
    ['finance', 'Challans & Payments'], ['lpco', 'LPCO & Documents'], ['tickets', 'Support Tickets'], ['audit', 'Audit Logs']
  ];
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header"><div><h1>Admin Panel</h1><p>Governance, assessments, user access and immutable audit trail</p></div></div>
    <div class="alert alert-warning">Administrative actions are recorded in the append-only audit log. Live mode enforces the same rules in Firestore Security Rules.</div>
    <div class="tabs" role="tablist">${tabs.map(([key, text], i) => `<button class="tab-btn ${i === 0 ? 'active' : ''}" type="button" role="tab" data-tab="${key}">${text}</button>`).join('')}</div>
    <div id="admin-panel"></div>`;

  const panel = qs('#admin-panel');
  function renderTab(key) {
    host.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === key));
    if (key === 'overview') {
      panel.innerHTML = `<div class="grid grid-4">
        <div class="kpi-card kpi-blue"><div class="kpi-label">Organizations</div><div class="kpi-value">${orgs.length}</div></div>
        <div class="kpi-card kpi-blue"><div class="kpi-label">Users</div><div class="kpi-value">${users.length}</div></div>
        <div class="kpi-card kpi-amber"><div class="kpi-label">Pending Assessments</div><div class="kpi-value">${assessments.filter(a => ['pending', 'in_review', 'docs_requested'].includes(a.status)).length}</div></div>
        <div class="kpi-card kpi-red"><div class="kpi-label">Open Tickets</div><div class="kpi-value">${tickets.filter(t => ['open', 'in_progress'].includes(t.status)).length}</div></div>
      </div>
      <div class="card mt-3"><div class="card-header"><h3>Recent Audit Events</h3></div>
        <div class="table-wrap"><table class="data-table"><thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Summary</th><th>Outcome</th></tr></thead><tbody>
          ${[...auditLogs].sort((a, b) => (b.timestamp || '') < (a.timestamp || '') ? -1 : 1).slice(0, 10).map(a => `<tr><td>${dateTime(a.timestamp)}</td><td>${escapeHtml(a.actorRole)}</td><td><code>${escapeHtml(a.action)}</code></td><td>${escapeHtml(a.summary)}</td><td>${badge(a.outcome)}</td></tr>`).join('')}
        </tbody></table></div>
      </div>`;
    } else if (key === 'review') {
      panel.innerHTML = `<div class="card"><div class="card-header"><h3>Declaration Review &amp; Assessment</h3></div><div id="admin-review-table"></div></div>`;
      const rows = [...declarations].sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
      renderTable({
        container: '#admin-review-table',
        rows,
        pageSize: 10,
        columns: [
          { key: 'gdNumber', label: 'GD Number', render: d => `<a href="declaration-detail.html?id=${encodeURIComponent(d.id)}"><strong>${escapeHtml(d.gdNumber)}</strong></a>` },
          { key: 'companyName', label: 'Company' },
          { key: 'customsValue', label: 'Customs Value', class: 'text-right', render: d => money(d.customsValue, d.currency) },
          { key: 'status', label: 'Status', render: d => badge(d.status) },
          { key: 'actions', label: 'Actions', sortable: false, render: d => `<button class="btn btn-primary btn-sm" type="button" data-assess="${escapeHtml(d.id)}">Assess</button> ${DECLARATION_TRANSITIONS[d.status]?.length ? `<button class="btn btn-secondary btn-sm" type="button" data-transition="${escapeHtml(d.id)}">Change Status</button>` : ''}` }
        ]
      });
      panel.querySelectorAll('[data-assess]').forEach(btn => btn.addEventListener('click', () => openAssessmentModal(btn.dataset.assess)));
      panel.querySelectorAll('[data-transition]').forEach(btn => btn.addEventListener('click', () => openStatusModal(btn.dataset.transition)));
    } else if (key === 'users') {
      panel.innerHTML = `
        <div class="grid grid-2">
          <div class="card"><div class="card-header"><h3>Users (${users.length})</h3></div><div id="admin-users-table"></div></div>
          <div class="card"><div class="card-header"><h3>Organizations (${orgs.length})</h3><button class="btn btn-primary btn-sm" type="button" id="add-org">+ New Company</button></div><div id="admin-orgs-table"></div></div>
        </div>`;
      renderTable({
        container: '#admin-users-table', rows: users, pageSize: 8,
        columns: [
          { key: 'displayName', label: 'Name' }, { key: 'role', label: 'Role', render: u => escapeHtml(ROLE_LABELS[u.role] || u.role) },
          { key: 'accountStatus', label: 'Status', render: u => badge(u.accountStatus) },
          { key: 'actions', label: 'Actions', sortable: false, render: u => u.id === user.id ? '<span class="text-muted">You</span>' : `<button class="btn btn-secondary btn-sm" type="button" data-edit-user="${escapeHtml(u.id)}">Manage</button>` }
        ]
      });
      renderTable({
        container: '#admin-orgs-table', rows: orgs, pageSize: 8,
        columns: [
          { key: 'name', label: 'Company' }, { key: 'ntn', label: 'NTN' },
          { key: 'status', label: 'Status', render: o => badge(o.status) },
          { key: 'actions', label: 'Actions', sortable: false, render: o => `<button class="btn btn-secondary btn-sm" type="button" data-edit-org="${escapeHtml(o.id)}">Edit</button>` }
        ]
      });
      panel.querySelectorAll('[data-edit-user]').forEach(btn => btn.addEventListener('click', () => openUserModal(btn.dataset.editUser)));
      panel.querySelectorAll('[data-edit-org]').forEach(btn => btn.addEventListener('click', () => openOrgModal(btn.dataset.editOrg)));
      qs('#add-org').addEventListener('click', () => openOrgModal(''));
    } else if (key === 'finance') {
      panel.innerHTML = `<div class="grid grid-2">
        <div class="card"><div class="card-header"><h3>Challans (${challans.length})</h3></div><div id="admin-ch-table"></div></div>
        <div class="card"><div class="card-header"><h3>Simulated Payments (${payments.length})</h3></div><div id="admin-pay-table"></div></div>
      </div>`;
      renderTable({ container: '#admin-ch-table', rows: challans, pageSize: 8, columns: [
        { key: 'challanNumber', label: 'Challan No' }, { key: 'gdNumber', label: 'GD' },
        { key: 'totalPayable', label: 'Payable', class: 'text-right', render: c => money(c.totalPayable) },
        { key: 'status', label: 'Status', render: c => badge(c.status) }
      ] });
      renderTable({ container: '#admin-pay-table', rows: payments, pageSize: 8, columns: [
        { key: 'referenceNumber', label: 'Receipt' }, { key: 'amount', label: 'Amount', class: 'text-right', render: p => money(p.amount) },
        { key: 'status', label: 'Status', render: p => badge(p.status) },
        { key: 'isSimulated', label: 'Simulated', render: p => p.isSimulated ? 'Yes (Demo)' : 'No' }
      ] });
    } else if (key === 'lpco') {
      panel.innerHTML = `<div class="grid grid-2">
        <div class="card"><div class="card-header"><h3>LPCO Applications (${lpcos.length})</h3></div><div id="admin-lpco-table"></div></div>
        <div class="card"><div class="card-header"><h3>Documents (${docs.length})</h3></div><div id="admin-doc-table"></div></div>
      </div>`;
      renderTable({ container: '#admin-lpco-table', rows: lpcos, pageSize: 8, columns: [
        { key: 'applicationNumber', label: 'Application' }, { key: 'commodity', label: 'Commodity' },
        { key: 'status', label: 'Status', render: a => badge(a.status) },
        { key: 'rejectionReason', label: 'Reason' }
      ] });
      renderTable({ container: '#admin-doc-table', rows: docs, pageSize: 8, columns: [
        { key: 'fileName', label: 'File' }, { key: 'documentType', label: 'Type', render: d => escapeHtml(label(d.documentType)) },
        { key: 'status', label: 'Status', render: d => badge(d.status) }, { key: 'reviewNote', label: 'Review Note' }
      ] });
    } else if (key === 'tickets') {
      panel.innerHTML = `<div class="card"><div class="card-header"><h3>Support Tickets (${tickets.length})</h3></div><div id="admin-tickets-table"></div></div>`;
      renderTable({ container: '#admin-tickets-table', rows: tickets, pageSize: 10, columns: [
        { key: 'ticketNumber', label: 'Ticket' }, { key: 'subject', label: 'Subject' },
        { key: 'priority', label: 'Priority', render: t => badge(t.priority) },
        { key: 'status', label: 'Status', render: t => badge(t.status) },
        { key: 'actions', label: 'Actions', sortable: false, render: t => t.status !== 'resolved' && t.status !== 'closed' ? `<button class="btn btn-primary btn-sm" type="button" data-resolve="${escapeHtml(t.id)}">Resolve</button>` : '—' }
      ] });
      panel.querySelectorAll('[data-resolve]').forEach(btn => btn.addEventListener('click', () => {
        openModal({
          title: 'Resolve Support Ticket',
          bodyHtml: `<div class="form-group"><label for="admin-resolution">Resolution Note *</label><textarea id="admin-resolution" rows="3" required></textarea></div>`,
          confirmText: 'Resolve Ticket',
          onConfirm: async root => {
            const { resolveTicket } = await import('./support.js');
            try {
              await resolveTicket(btn.dataset.resolve, { status: 'resolved', assignedTo: user.id, resolutionNote: root.querySelector('#admin-resolution').value }, user);
              showToast('Ticket resolved', 'success');
              renderTab('tickets');
            } catch (err) {
              root.insertAdjacentHTML('beforeend', `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`);
              return false;
            }
          }
        });
      }));
    } else if (key === 'audit') {
      panel.innerHTML = `<div class="card"><div class="card-header"><h3>Append-Only Audit Log (${auditLogs.length})</h3></div><div id="admin-audit-table"></div></div>`;
      renderTable({ container: '#admin-audit-table', rows: [...auditLogs].sort((a, b) => (b.timestamp || '') < (a.timestamp || '') ? -1 : 1), pageSize: 12, columns: [
        { key: 'timestamp', label: 'Timestamp', render: a => dateTime(a.timestamp) },
        { key: 'actorRole', label: 'Actor Role' }, { key: 'action', label: 'Action' },
        { key: 'summary', label: 'Summary' }, { key: 'outcome', label: 'Outcome', render: a => badge(a.outcome) }
      ] });
    }
  }

  function openAssessmentModal(id) {
    const decl = declarations.find(d => d.id === id);
    openModal({
      title: `Assess ${decl.gdNumber}`,
      bodyHtml: `<form id="assess-form">
        <div class="form-group"><label for="asm-status">Assessment Status *</label>
          <select id="asm-status" name="status">${ENUMS.AssessmentStatus.map(s => `<option value="${s}">${escapeHtml(label(s))}</option>`).join('')}</select></div>
        <div class="form-group"><label for="asm-notes">Notes</label><textarea id="asm-notes" rows="2"></textarea></div>
        <div class="form-group"><label for="asm-docs">Requested Documents (comma-separated)</label><input id="asm-docs" placeholder="invoice, packing_list"></div>
        <div class="form-group"><label for="asm-reason">Decision Reason</label><input id="asm-reason"></div>
        <div class="checkbox-row"><input type="checkbox" id="asm-hs"><label for="asm-hs">HS Code Verified</label></div>
        <div class="checkbox-row"><input type="checkbox" id="asm-value"><label for="asm-value">Declared Value Verified</label></div>
        <div id="assess-error"></div></form>`,
      confirmText: 'Save Assessment',
      onConfirm: async root => {
        try {
          await createAssessment(id, {
            status: root.querySelector('#asm-status').value,
            notes: root.querySelector('#asm-notes').value,
            requestedDocuments: root.querySelector('#asm-docs').value.split(',').map(s => s.trim()).filter(Boolean),
            decisionReason: root.querySelector('#asm-reason').value,
            hsCodeVerified: root.querySelector('#asm-hs').checked,
            valueVerified: root.querySelector('#asm-value').checked
          }, user);
          showToast('Assessment recorded', 'success');
          initAdminPage(user);
        } catch (err) {
          root.querySelector('#assess-error').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
          return false;
        }
      }
    });
  }

  function openStatusModal(id) {
    const decl = declarations.find(d => d.id === id);
    const targets = DECLARATION_TRANSITIONS[decl.status] || [];
    openModal({
      title: `Change Status — ${decl.gdNumber}`,
      bodyHtml: `<p>Current: <strong>${escapeHtml(label(decl.status))}</strong></p>
        <div class="form-group"><label for="status-target">Target Status *</label>
          <select id="status-target">${targets.map(s => `<option value="${s}">${escapeHtml(label(s))}</option>`).join('')}</select></div>
        <div class="form-group"><label for="status-reason">Reason (required for rejection)</label><input id="status-reason"></div>
        <div id="status-error"></div>`,
      confirmText: 'Update Status',
      onConfirm: async root => {
        try {
          await reviewDeclarationStatus(id, { status: root.querySelector('#status-target').value, reason: root.querySelector('#status-reason').value }, user);
          showToast('Declaration status updated', 'success');
          initAdminPage(user);
        } catch (err) {
          root.querySelector('#status-error').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
          return false;
        }
      }
    });
  }

  function openUserModal(id) {
    const u = users.find(x => x.id === id);
    openModal({
      title: `Manage User — ${u.displayName}`,
      bodyHtml: `<div class="form-group"><label for="user-role">Role</label>
          <select id="user-role">${ENUMS.Role.map(r => `<option value="${r}" ${r === u.role ? 'selected' : ''}>${escapeHtml(ROLE_LABELS[r])}</option>`).join('')}</select></div>
        <div class="form-group"><label for="user-status">Account Status</label>
          <select id="user-status">${ENUMS.AccountStatus.map(s => `<option value="${s}" ${s === u.accountStatus ? 'selected' : ''}>${escapeHtml(label(s))}</option>`).join('')}</select></div>
        <div class="form-group"><label for="user-org">Organization</label>
          <select id="user-org">${orgs.map(o => `<option value="${escapeHtml(o.id)}" ${o.id === u.organizationId ? 'selected' : ''}>${escapeHtml(o.name)}</option>`).join('')}</select></div>
        <div id="user-error"></div>`,
      confirmText: 'Save Changes',
      onConfirm: async root => {
        try {
          await updateUserRoleStatus(id, {
            role: root.querySelector('#user-role').value,
            accountStatus: root.querySelector('#user-status').value,
            organizationId: root.querySelector('#user-org').value
          }, user);
          showToast('User updated and audit-logged', 'success');
          initAdminPage(user);
        } catch (err) {
          root.querySelector('#user-error').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
          return false;
        }
      }
    });
  }

  function openOrgModal(id) {
    const o = orgs.find(x => x.id === id);
    openModal({
      title: o ? `Edit Company — ${o.name}` : 'New Company',
      bodyHtml: `<div class="form-row">
          <div class="form-group"><label for="org-name">Company Name *</label><input id="org-name" value="${escapeHtml(o?.name || '')}" required></div>
          <div class="form-group"><label for="org-ntn">NTN *</label><input id="org-ntn" value="${escapeHtml(o?.ntn || '')}" placeholder="1234567-8" required></div></div>
        <div class="form-row">
          <div class="form-group"><label for="org-type">Type</label><select id="org-type">${ENUMS.OrgType.map(t => `<option value="${t}" ${t === o?.type ? 'selected' : ''}>${escapeHtml(label(t))}</option>`).join('')}</select></div>
          <div class="form-group"><label for="org-city">City *</label><input id="org-city" value="${escapeHtml(o?.city || '')}" required></div></div>
        <div class="form-group"><label for="org-address">Address *</label><input id="org-address" value="${escapeHtml(o?.address || '')}" required></div>
        <div class="form-row">
          <div class="form-group"><label for="org-email">Contact Email *</label><input id="org-email" type="email" value="${escapeHtml(o?.contactEmail || '')}" required></div>
          <div class="form-group"><label for="org-phone">Contact Phone *</label><input id="org-phone" value="${escapeHtml(o?.contactPhone || '')}" required></div></div>
        ${o ? `<div class="form-group"><label for="org-status">Status</label><select id="org-status"><option value="active" ${o.status === 'active' ? 'selected' : ''}>Active</option><option value="suspended" ${o.status === 'suspended' ? 'selected' : ''}>Suspended</option></select></div>` : ''}
        <div id="org-error"></div>`,
      confirmText: o ? 'Save Company' : 'Create Company',
      onConfirm: async root => {
        const payload = {
          name: root.querySelector('#org-name').value, ntn: root.querySelector('#org-ntn').value,
          type: root.querySelector('#org-type').value, city: root.querySelector('#org-city').value,
          address: root.querySelector('#org-address').value, contactEmail: root.querySelector('#org-email').value,
          contactPhone: root.querySelector('#org-phone').value, status: root.querySelector('#org-status')?.value
        };
        try {
          if (o) await updateOrganization(o.id, payload, user);
          else await createOrganization(payload, user);
          showToast(o ? 'Company updated' : 'Company created', 'success');
          initAdminPage(user);
        } catch (err) {
          root.querySelector('#org-error').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
          return false;
        }
      }
    });
  }

  host.querySelectorAll('[data-tab]').forEach(btn => btn.addEventListener('click', () => renderTab(btn.dataset.tab)));
  renderTab('overview');
}

export async function initSettingsPage(user) {
  const org = user.organizationId ? await DataService.getById('organizations', user.organizationId) : null;
  let prefs = {};
  try { prefs = JSON.parse(demoStorage.getItem(`tradeport:prefs:${user.id}`) || '{}'); } catch (_) {}
  qs('#page-body').innerHTML = `
    <div class="page-header"><div><h1>Settings</h1><p>Company profile and notification preferences</p></div></div>
    <div class="grid grid-2">
      <div class="card"><div class="card-header"><h3>Company Profile</h3></div>
        ${org ? `<dl class="detail-grid">
          <div class="detail-item"><dt>Company</dt><dd>${escapeHtml(org.name)}</dd></div>
          <div class="detail-item"><dt>NTN</dt><dd>${escapeHtml(org.ntn)}</dd></div>
          <div class="detail-item"><dt>Type</dt><dd>${escapeHtml(label(org.type))}</dd></div>
          <div class="detail-item"><dt>City</dt><dd>${escapeHtml(org.city)}</dd></div>
          <div class="detail-item"><dt>Email</dt><dd>${escapeHtml(org.contactEmail)}</dd></div>
          <div class="detail-item"><dt>Phone</dt><dd>${escapeHtml(org.contactPhone)}</dd></div>
        </dl>
        <h3 style="font-size:14px;margin-top:16px">Authorized Representatives</h3>
        ${(org.authorizedRepresentatives || []).length ? `<ul>${org.authorizedRepresentatives.map(r => `<li>${escapeHtml(r.name)} — ${escapeHtml(r.role)} (${escapeHtml(r.phone || '')})</li>`).join('')}</ul>` : '<p class="text-muted">None listed</p>'}
        ${can(user, 'manage_organizations') ? `<p class="mt-2"><a class="btn btn-secondary btn-sm" href="admin.html">Manage company in Admin Panel</a></p>` : '<p class="text-muted mt-2">Contact an administrator to update company details.</p>'}
        ` : '<div class="empty-state">No organization assigned</div>'}
      </div>
      <div class="card"><div class="card-header"><h3>Notification Preferences</h3></div>
        <form id="prefs-form">
          <div class="checkbox-row"><input type="checkbox" id="pref-declaration" ${prefs.declarationUpdates !== false ? 'checked' : ''}><label for="pref-declaration">Declaration status updates</label></div>
          <div class="checkbox-row"><input type="checkbox" id="pref-payment" ${prefs.paymentReminders !== false ? 'checked' : ''}><label for="pref-payment">Payment &amp; overdue reminders</label></div>
          <div class="checkbox-row"><input type="checkbox" id="pref-document" ${prefs.documentUpdates !== false ? 'checked' : ''}><label for="pref-document">Document &amp; LPCO updates</label></div>
          <button class="btn btn-primary mt-2" type="submit">Save Preferences</button>
        </form>
        <p class="text-muted mt-2" style="font-size:12px">${APP_CONFIG.name} ${APP_CONFIG.version} · Independent demonstration workspace</p>
      </div>
    </div>`;
  qs('#prefs-form').addEventListener('submit', e => {
    e.preventDefault();
    demoStorage.setItem(`tradeport:prefs:${user.id}`, JSON.stringify({
      declarationUpdates: qs('#pref-declaration').checked,
      paymentReminders: qs('#pref-payment').checked,
      documentUpdates: qs('#pref-document').checked
    }));
    showToast('Notification preferences saved', 'success');
  });
}

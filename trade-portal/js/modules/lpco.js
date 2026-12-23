import { DataService } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { ENUMS, LPCO_TRANSITIONS } from '../config/app.config.js';
import { assertPermission, can, canAccessOrg, filterByOrg } from '../utils/permissions.js';
import { generateReference, uid } from '../utils/id.js';
import { required, hsCode, positiveNumber } from '../utils/validators.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { badge, date, dateTime, label } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { openModal } from '../components/modal.js';
import { licenseApplicationHtml, printDocument } from '../utils/pdf.js';

function assertOrg(actor, organizationId) {
  if (!canAccessOrg(actor, organizationId)) {
    throw Object.assign(new Error('Access denied: record belongs to another organization'), { code: 'PERMISSION_DENIED' });
  }
}
export async function generateLpcoNumber() {
  const existing = await DataService.queryAll('lpcoApplications', []);
  return generateReference('LPCO', existing.map(a => a.applicationNumber));
}

export function validateLpcoPayload(payload) {
  const errors = {};
  for (const [key, name] of [['type', 'Type'], ['commodity', 'Commodity'], ['unit', 'Unit'], ['purpose', 'Purpose']]) {
    const m = required(payload[key], name);
    if (m) errors[key] = m;
  }
  if (payload.type && !ENUMS.LPCOType.includes(payload.type)) errors.type = 'Invalid LPCO type';
  if (hsCode(payload.hsCode)) errors.hsCode = hsCode(payload.hsCode);
  const q = positiveNumber(payload.quantity, 'Quantity');
  if (q) errors.quantity = q;
  return errors;
}

export async function createLpcoApplication(payload, actor) {
  assertPermission(actor, 'apply_lpco');
  const errors = validateLpcoPayload(payload);
  if (Object.keys(errors).length) {
    throw Object.assign(new Error('Invalid LPCO application details'), { code: 'VALIDATION_FAILED', errors });
  }
  let orgId = actor.organizationId;
  if (payload.declarationId) {
    const decl = await DataService.getById('declarations', payload.declarationId);
    if (!decl) throw Object.assign(new Error('Linked declaration not found'), { code: 'NOT_FOUND' });
    assertOrg(actor, decl.organizationId);
    orgId = decl.organizationId;
  }
  const applicationNumber = await generateLpcoNumber();
  const record = await DataService.create('lpcoApplications', {
    id: uid('lpco'),
    applicationNumber,
    organizationId: orgId,
    declarationId: payload.declarationId || '',
    type: payload.type,
    commodity: String(payload.commodity).trim(),
    hsCode: String(payload.hsCode).trim(),
    quantity: Number(payload.quantity),
    unit: String(payload.unit).trim(),
    purpose: String(payload.purpose).trim(),
    status: 'draft',
    submittedAt: null,
    decisionBy: '',
    decisionAt: null,
    rejectionReason: ''
  }, { actorId: actor?.id });
  await AuditService.log({
    actor, action: 'LPCO_DRAFT_CREATED', entityType: 'lpco', entityId: record.id,
    summary: `Created draft ${applicationNumber}`, organizationId: orgId,
    after: { status: 'draft' }
  });
  return record;
}

export async function submitLpco(id, actor) {
  assertPermission(actor, 'apply_lpco');
  const app = await DataService.getById('lpcoApplications', id);
  if (!app) throw Object.assign(new Error('LPCO application not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, app.organizationId);
  if (!LPCO_TRANSITIONS[app.status]?.includes('submitted')) {
    throw Object.assign(new Error('Only draft applications can be submitted'), { code: 'INVALID_STATE' });
  }
  const updated = await DataService.update('lpcoApplications', id, { status: 'submitted', submittedAt: new Date().toISOString() }, { actorId: actor?.id });
  await Notifications.notifyOrg(app.organizationId, {
    type: 'lpco_update', title: 'LPCO submitted',
    message: `${app.applicationNumber} is awaiting review.`,
    entityType: 'lpco', entityId: id
  });
  await AuditService.log({
    actor, action: 'LPCO_SUBMITTED', entityType: 'lpco', entityId: id,
    summary: `Submitted ${app.applicationNumber}`, organizationId: app.organizationId,
    before: { status: 'draft' }, after: { status: 'submitted' }
  });
  return updated;
}

export async function reviewLpco(id, { decision, rejectionReason = '' }, actor) {
  assertPermission(actor, 'review_lpco');
  const app = await DataService.getById('lpcoApplications', id);
  if (!app) throw Object.assign(new Error('LPCO application not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, app.organizationId);
  if (!['submitted', 'under_review'].includes(app.status)) {
    throw Object.assign(new Error('Application is not awaiting review'), { code: 'INVALID_STATE' });
  }
  if (!['approved', 'rejected'].includes(decision)) {
    throw Object.assign(new Error('Decision must be approved or rejected'), { code: 'VALIDATION_FAILED' });
  }
  if (decision === 'rejected' && !String(rejectionReason).trim()) {
    throw Object.assign(new Error('A rejection reason is required'), { code: 'VALIDATION_FAILED' });
  }
  const updated = await DataService.update('lpcoApplications', id, {
    status: decision, decisionBy: actor.id, decisionAt: new Date().toISOString(),
    rejectionReason: decision === 'rejected' ? String(rejectionReason).trim() : ''
  }, { actorId: actor?.id });
  await Notifications.notifyOrg(app.organizationId, {
    type: 'lpco_update', title: `LPCO ${decision}`,
    message: `${app.applicationNumber} was ${decision}.${updated.rejectionReason ? ` Reason: ${updated.rejectionReason}` : ''}`,
    entityType: 'lpco', entityId: id
  });
  await AuditService.log({
    actor, action: `LPCO_${decision.toUpperCase()}`, entityType: 'lpco', entityId: id,
    summary: `${decision} ${app.applicationNumber}`, organizationId: app.organizationId,
    before: { status: app.status }, after: { status: decision, rejectionReason: updated.rejectionReason }
  });
  return updated;
}

export async function getLpco(id, actor) {
  const app = await DataService.getById('lpcoApplications', id);
  if (!app) return null;
  assertOrg(actor, app.organizationId);
  return app;
}

export function filterLpco(records, filters = {}) {
  let items = [...records];
  if (filters.status) items = items.filter(a => a.status === filters.status);
  if (filters.type) items = items.filter(a => a.type === filters.type);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(a => [a.applicationNumber, a.commodity, a.hsCode].some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function listLpco(actor, filters = {}) {
  const all = filterByOrg(await DataService.queryAll('lpcoApplications', []), actor);
  return filterLpco(all, filters).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
}

export async function initLpcoPage(user) {
  const [apps, declarations] = await Promise.all([listLpco(user, {}), DataService.queryAll('declarations', [])]);
  const ownDecls = filterByOrg(declarations, user);
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>LPCO Applications</h1><p>Licenses, permits and certificates tied to trade declarations</p></div>
    </div>
    <div class="grid grid-2">
      <div class="card"><div class="card-header"><h3>New LPCO Application</h3></div>
        <form id="lpco-form" novalidate>
          <div class="form-row">
            <div class="form-group"><label for="lpco-type">Type *</label>
              <select id="lpco-type" name="type">${ENUMS.LPCOType.map(t => `<option value="${t}">${escapeHtml(label(t))}</option>`).join('')}</select></div>
            <div class="form-group"><label for="lpco-decl">Linked Declaration</label>
              <select id="lpco-decl" name="declarationId"><option value="">None</option>${ownDecls.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.gdNumber)} — ${escapeHtml(d.companyName)}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label for="lpco-commodity">Commodity *</label><input id="lpco-commodity" name="commodity" required></div>
          <div class="form-row">
            <div class="form-group" id="grp-hsCode"><label for="lpco-hsCode">HS Code *</label><input id="lpco-hsCode" name="hsCode" placeholder="8542.3100" required><div class="field-error"></div></div>
            <div class="form-group"><label for="lpco-unit">Unit *</label><input id="lpco-unit" name="unit" value="PCS" required></div>
          </div>
          <div class="form-group"><label for="lpco-quantity">Quantity *</label><input id="lpco-quantity" name="quantity" type="number" min="0.01" step="any" required></div>
          <div class="form-group"><label for="lpco-purpose">Purpose *</label><textarea id="lpco-purpose" name="purpose" rows="2" required></textarea></div>
          <div id="lpco-form-alert"></div>
          <div class="page-actions">
            <button class="btn btn-secondary" type="submit" data-action="draft" ${can(user, 'apply_lpco') ? '' : 'disabled'}>Save Draft</button>
            <button class="btn btn-primary" type="submit" data-action="submit" ${can(user, 'apply_lpco') ? '' : 'disabled'}>Save &amp; Submit</button>
          </div>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>Application Summary</h3></div>
        <dl class="detail-grid">
          <div class="detail-item"><dt>Total</dt><dd>${apps.length}</dd></div>
          <div class="detail-item"><dt>Under Review</dt><dd>${apps.filter(a => ['submitted', 'under_review'].includes(a.status)).length}</dd></div>
          <div class="detail-item"><dt>Approved</dt><dd>${apps.filter(a => a.status === 'approved').length}</dd></div>
          <div class="detail-item"><dt>Rejected</dt><dd>${apps.filter(a => a.status === 'rejected').length}</dd></div>
        </dl>
        <div class="alert alert-warning mt-2">LPCO applications are simulated demonstration records, not regulatory licenses.</div>
      </div>
    </div>
    <div class="card mt-3">
      <div class="table-toolbar">
        <label class="sr-only" for="lpco-q">Search LPCO</label>
        <input id="lpco-q" type="search" placeholder="Search application, commodity, HS code...">
        <label class="sr-only" for="lpco-status">Status</label>
        <select id="lpco-status"><option value="">All statuses</option>${ENUMS.LPCOStatus.map(s => `<option value="${s}">${escapeHtml(label(s))}</option>`).join('')}</select>
      </div>
      <div id="lpco-table"></div>
    </div>`;

  qs('#lpco-form').addEventListener('submit', async e => {
    e.preventDefault();
    const submit = e.submitter?.dataset.action === 'submit';
    const data = Object.fromEntries(new FormData(e.target).entries());
    const alertBox = qs('#lpco-form-alert');
    alertBox.innerHTML = '';
    qs('#grp-hsCode').classList.remove('has-error');
    qs('#grp-hsCode .field-error').textContent = '';
    const errors = validateLpcoPayload(data);
    if (Object.keys(errors).length) {
      if (errors.hsCode) { qs('#grp-hsCode').classList.add('has-error'); qs('#grp-hsCode .field-error').textContent = errors.hsCode; }
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(Object.values(errors).join(' · '))}</div>`;
      return;
    }
    try {
      const created = await createLpcoApplication(data, user);
      if (submit) await submitLpco(created.id, user);
      showToast(`${created.applicationNumber} ${submit ? 'submitted' : 'saved as draft'}`, 'success');
      initLpcoPage(user);
    } catch (err) { alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`; }
  });

  const columns = [
    { key: 'applicationNumber', label: 'Application No', render: a => `<strong>${escapeHtml(a.applicationNumber)}</strong>` },
    { key: 'type', label: 'Type', render: a => escapeHtml(label(a.type)) },
    { key: 'commodity', label: 'Commodity' },
    { key: 'hsCode', label: 'HS Code' },
    { key: 'status', label: 'Status', render: a => badge(a.status) },
    { key: 'createdAt', label: 'Created', render: a => date(a.createdAt) },
    { key: 'actions', label: 'Actions', sortable: false, render: a => `
      <button class="btn btn-secondary btn-sm" type="button" data-print="${escapeHtml(a.id)}">Print</button>
      ${a.status === 'draft' && can(user, 'apply_lpco') ? `<button class="btn btn-primary btn-sm" type="button" data-submit="${escapeHtml(a.id)}">Submit</button>` : ''}
      ${['submitted', 'under_review'].includes(a.status) && can(user, 'review_lpco') ? `<button class="btn btn-success btn-sm" type="button" data-decision="approved" data-id="${escapeHtml(a.id)}">Approve</button> <button class="btn btn-danger btn-sm" type="button" data-decision="rejected" data-id="${escapeHtml(a.id)}">Reject</button>` : ''}` }
  ];
  let table = null;
  function refresh() {
    const filtered = filterLpco(apps, { q: qs('#lpco-q').value.trim(), status: qs('#lpco-status').value });
    if (table) table.setRows(filtered);
    else table = renderTable({ container: '#lpco-table', columns, rows: filtered, pageSize: 8, emptyMessage: 'No LPCO applications found' });
    host.querySelectorAll('[data-print]').forEach(btn => btn.addEventListener('click', () => {
      const app = apps.find(a => a.id === btn.dataset.print);
      if (app) printDocument(licenseApplicationHtml(app), app.applicationNumber);
    }));
    host.querySelectorAll('[data-submit]').forEach(btn => btn.addEventListener('click', async () => {
      try { await submitLpco(btn.dataset.submit, user); showToast('LPCO submitted', 'success'); initLpcoPage(user); }
      catch (err) { showToast(err.message, 'error'); }
    }));
    host.querySelectorAll('[data-decision]').forEach(btn => btn.addEventListener('click', () => {
      const decision = btn.dataset.decision;
      const id = btn.dataset.id;
      openModal({
        title: decision === 'approved' ? 'Approve LPCO Application' : 'Reject LPCO Application',
        bodyHtml: `<p>${decision === 'approved' ? 'Approve this simulated LPCO application?' : 'Provide a rejection reason visible to the applicant:'}</p>
          ${decision === 'rejected' ? '<div class="form-group"><label for="lpco-reason">Rejection Reason *</label><textarea id="lpco-reason" rows="3" required></textarea></div>' : ''}
          <div id="lpco-review-error"></div>`,
        confirmText: decision === 'approved' ? 'Approve' : 'Reject',
        onConfirm: async root => {
          try {
            await reviewLpco(id, { decision, rejectionReason: root.querySelector('#lpco-reason')?.value || '' }, user);
            showToast(`LPCO ${decision}`, 'success');
            initLpcoPage(user);
          } catch (err) {
            root.querySelector('#lpco-review-error').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
            return false;
          }
        }
      });
    }));
  }
  qs('#lpco-q').addEventListener('input', refresh);
  qs('#lpco-status').addEventListener('input', refresh);
  refresh();
}

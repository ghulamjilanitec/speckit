import { DataService } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { transitionDeclarationStatus } from './declarations.js';
import { assertPermission, canAccessOrg, filterByOrg } from '../utils/permissions.js';
import { generateReference, uid } from '../utils/id.js';
import { validateChallanCharges } from '../utils/validators.js';
import { escapeHtml, qs, pageParam } from '../utils/dom.js';
import { badge, date, dateTime, label, money } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { openModal, closeModal } from '../components/modal.js';
import { challanHtml, printDocument } from '../utils/pdf.js';

const CHARGE_KEYS = ['dutyAmount', 'salesTax', 'additionalCustomsDuty', 'regulatoryDuty', 'otherCharges'];

export function calculateChallanTotals(charges = {}) {
  return Math.round(CHARGE_KEYS.reduce((sum, key) => sum + (Number(charges[key]) || 0), 0) * 100) / 100;
}
export async function generateChallanNumber() {
  const existing = await DataService.queryAll('challans', []);
  return generateReference('CH', existing.map(c => c.challanNumber));
}
function assertOrg(actor, record) {
  if (!canAccessOrg(actor, record.organizationId)) {
    throw Object.assign(new Error('Access denied: record belongs to another organization'), { code: 'PERMISSION_DENIED' });
  }
}

export async function generateChallan(declarationId, charges, actor) {
  assertPermission(actor, 'generate_challan');
  const decl = await DataService.getById('declarations', declarationId);
  if (!decl) throw Object.assign(new Error('Declaration not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, decl);
  const errors = validateChallanCharges(charges);
  if (Object.keys(errors).length) {
    throw Object.assign(new Error('Invalid challan charges or due date'), { code: 'VALIDATION_FAILED', errors });
  }
  const existing = await DataService.queryAll('challans', [{ field: 'declarationId', op: '==', value: declarationId }]);
  if (existing.length) throw Object.assign(new Error('A challan already exists for this declaration'), { code: 'INVALID_STATE' });

  // Enforce declaration state transition before creating the challan
  await transitionDeclarationStatus(declarationId, 'challan_generated', actor, {}, 'CHALLAN_GENERATED');
  const issueDate = new Date().toISOString();
  const dueDate = String(charges.dueDate).includes('T') ? charges.dueDate : new Date(charges.dueDate).toISOString();
  const totalPayable = calculateChallanTotals(charges);
  const challanNumber = await generateChallanNumber();
  const record = await DataService.create('challans', {
    id: uid('ch'),
    challanNumber,
    declarationId,
    gdNumber: decl.gdNumber,
    organizationId: decl.organizationId,
    importerName: decl.companyName || decl.importerExporterName,
    ntn: decl.ntn,
    issueDate,
    dueDate,
    dutyAmount: Number(charges.dutyAmount || 0),
    salesTax: Number(charges.salesTax || 0),
    additionalCustomsDuty: Number(charges.additionalCustomsDuty || 0),
    regulatoryDuty: Number(charges.regulatoryDuty || 0),
    otherCharges: Number(charges.otherCharges || 0),
    totalPayable,
    status: 'unpaid',
    paidAt: null,
    paymentId: null
  }, { actorId: actor?.id });
  await Notifications.notifyOrg(decl.organizationId, {
    type: 'payment_reminder',
    title: 'Challan generated',
    message: `${challanNumber} for ${decl.gdNumber} is payable: ${money(totalPayable)} (simulated).`,
    entityType: 'challan', entityId: record.id
  });
  await AuditService.log({
    actor, action: 'CHALLAN_GENERATED', entityType: 'challan', entityId: record.id,
    summary: `Generated ${challanNumber} for ${decl.gdNumber}`, organizationId: decl.organizationId,
    after: { status: 'unpaid', totalPayable }
  });
  return record;
}

export async function evaluateOverdueChallans(actor = null) {
  const all = await DataService.queryAll('challans', []);
  const now = Date.now();
  const updated = [];
  for (const c of all) {
    if (!['unpaid', 'pending', 'failed'].includes(c.status)) continue;
    if (!c.dueDate || new Date(c.dueDate).getTime() >= now) continue;
    const next = await DataService.update('challans', c.id, { status: 'overdue' });
    await Notifications.notifyOrg(c.organizationId, {
      type: 'payment_reminder', title: 'Challan overdue',
      message: `${c.challanNumber} is past its due date. Record a simulated payment to proceed.`,
      entityType: 'challan', entityId: c.id
    });
    await AuditService.log({
      actor, action: 'CHALLAN_OVERDUE', entityType: 'challan', entityId: c.id,
      summary: `Marked ${c.challanNumber} overdue`, organizationId: c.organizationId,
      before: { status: c.status }, after: { status: 'overdue' }
    });
    updated.push(next);
  }
  return updated;
}

export async function getChallan(id, actor) {
  const record = await DataService.getById('challans', id);
  if (!record) return null;
  assertOrg(actor, record);
  return record;
}

export function filterChallans(records, filters = {}) {
  let items = [...records];
  if (filters.status) items = items.filter(c => c.status === filters.status);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(c => [c.challanNumber, c.gdNumber, c.importerName, c.ntn].some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function listChallans(actor, filters = {}) {
  const all = filterByOrg(await DataService.queryAll('challans', []), actor);
  return filterChallans(all, filters).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
}

/* ----------------------------- UI Pages ----------------------------- */

export async function initChallansPage(user) {
  await evaluateOverdueChallans(user);
  const host = qs('#page-body');
  const declarations = filterByOrg(await DataService.queryAll('declarations', []), user)
    .filter(d => d.status === 'submitted' || d.status === 'assessment_in_progress' || d.status === 'documents_under_review');
  const rows = await listChallans(user, {});
  const generateFor = pageParam('generateFor');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>Customs Challans</h1><p>Assessment charges and simulated settlement references</p></div>
      <div class="page-actions">
        ${declarations.length ? '<button class="btn btn-primary" type="button" id="new-challan">+ Generate Challan</button>' : ''}
        <a class="btn btn-secondary" href="payments.html">Payment History</a>
      </div>
    </div>
    <div class="alert alert-warning">All challans are generated by an independent demo system using a simulated charge schedule. No real tax or duty is assessed or collected.</div>
    <div class="card">
      <div class="table-toolbar">
        <label class="sr-only" for="ch-q">Search challans</label>
        <input id="ch-q" type="search" placeholder="Search challan or GD number...">
        <label class="sr-only" for="ch-status">Status</label>
        <select id="ch-status"><option value="">All statuses</option>${['unpaid', 'pending', 'overdue', 'paid', 'failed'].map(s => `<option value="${s}">${escapeHtml(label(s))}</option>`).join('')}</select>
      </div>
      <div id="ch-table"></div>
    </div>`;

  let table = null;
  const columns = [
    { key: 'challanNumber', label: 'Challan No', render: r => `<a href="challan-detail.html?id=${encodeURIComponent(r.id)}"><strong>${escapeHtml(r.challanNumber)}</strong></a>` },
    { key: 'gdNumber', label: 'GD Reference', render: r => `<a href="declaration-detail.html?id=${encodeURIComponent(r.declarationId)}">${escapeHtml(r.gdNumber)}</a>` },
    { key: 'importerName', label: 'Importer / Company' },
    { key: 'dueDate', label: 'Due Date', render: r => date(r.dueDate) },
    { key: 'totalPayable', label: 'Total Payable', class: 'text-right', render: r => money(r.totalPayable) },
    { key: 'status', label: 'Status', render: r => badge(r.status) },
    { key: 'actions', label: 'Actions', sortable: false, render: r => `<a class="btn btn-secondary btn-sm" href="challan-detail.html?id=${encodeURIComponent(r.id)}">View</a>` }
  ];
  function refresh() {
    const filtered = filterChallans(rows, { q: qs('#ch-q').value.trim(), status: qs('#ch-status').value });
    if (table) table.setRows(filtered);
    else table = renderTable({ container: '#ch-table', columns, rows: filtered, pageSize: 8, emptyMessage: 'No challans found' });
  }
  qs('#ch-q').addEventListener('input', refresh);
  qs('#ch-status').addEventListener('input', refresh);
  refresh();

  const openGenerate = presetId => {
    openModal({
      title: 'Generate Simulated Challan',
      bodyHtml: `<form id="challan-gen-form" novalidate>
        <div class="form-group"><label for="cg-decl">Declaration *</label>
          <select id="cg-decl" name="declarationId" required>${declarations.map(d => `<option value="${escapeHtml(d.id)}" ${d.id === presetId ? 'selected' : ''}>${escapeHtml(d.gdNumber)} — ${escapeHtml(d.companyName)} (${money(d.customsValue, d.currency)})</option>`).join('')}</select>
        </div>
        <div class="form-row"><div class="form-group"><label for="cg-duty">Customs Duty</label><input id="cg-duty" type="number" min="0" step="0.01" value="0" required></div>
        <div class="form-group"><label for="cg-sales-tax">Sales Tax</label><input id="cg-sales-tax" type="number" min="0" step="0.01" value="0" required></div></div>
        <div class="form-row"><div class="form-group"><label for="cg-additional">Additional Customs Duty</label><input id="cg-additional" type="number" min="0" step="0.01" value="0" required></div>
        <div class="form-group"><label for="cg-regulatory">Regulatory Duty</label><input id="cg-regulatory" type="number" min="0" step="0.01" value="0" required></div></div>
        <div class="form-row"><div class="form-group"><label for="cg-other">Other Charges</label><input id="cg-other" type="number" min="0" step="0.01" value="0" required></div>
        <div class="form-group"><label for="cg-due">Due Date *</label><input id="cg-due" type="date" value="${new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)}" required></div></div>
        <p><strong>Total Payable:</strong> <span id="cg-total">PKR 0</span></p>
        <div id="cg-error"></div>
      </form>`,
      confirmText: 'Generate Challan',
      onConfirm: async root => {
        const form = root.querySelector('#challan-gen-form');
        const declarationId = root.querySelector('#cg-decl').value;
        const charges = {
          dutyAmount: Number(root.querySelector('#cg-duty').value),
          salesTax: Number(root.querySelector('#cg-sales-tax').value),
          additionalCustomsDuty: Number(root.querySelector('#cg-additional').value),
          regulatoryDuty: Number(root.querySelector('#cg-regulatory').value),
          otherCharges: Number(root.querySelector('#cg-other').value),
          dueDate: root.querySelector('#cg-due').value
        };
        try {
          const created = await generateChallan(declarationId, charges, user);
          showToast(`Generated ${created.challanNumber}`, 'success');
          location.href = `challan-detail.html?id=${encodeURIComponent(created.id)}`;
          return false;
        } catch (err) {
          root.querySelector('#cg-error').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
          return false;
        }
      }
    });
    const form = qs('#challan-gen-form');
    form?.querySelectorAll('input[type="number"]').forEach(inp => inp.addEventListener('input', () => {
      qs('#cg-total').textContent = money(calculateChallanTotals({
        dutyAmount: qs('#cg-duty').value, salesTax: qs('#cg-sales-tax').value,
        additionalCustomsDuty: qs('#cg-additional').value, regulatoryDuty: qs('#cg-regulatory').value,
        otherCharges: qs('#cg-other').value
      }));
    }));
  };
  qs('#new-challan')?.addEventListener('click', () => openGenerate(''));
  if (generateFor && declarations.some(d => d.id === generateFor)) openGenerate(generateFor);
}

export async function initChallanDetailPage(user) {
  const id = pageParam('id');
  const challan = await getChallan(id, user);
  if (!challan) { qs('#page-body').innerHTML = '<div class="empty-state"><strong>Challan not found</strong></div>'; return; }
  const decl = await DataService.getById('declarations', challan.declarationId);
  const payment = challan.paymentId ? await DataService.getById('payments', challan.paymentId) : null;
  qs('#page-body').innerHTML = `
    <div class="page-header">
      <div><h1>${escapeHtml(challan.challanNumber)}</h1><p>GD ${escapeHtml(challan.gdNumber)} · ${badge(challan.status)}</p></div>
      <div class="page-actions">
        <a class="btn btn-secondary" href="challans.html">Back</a>
        <button class="btn btn-secondary" type="button" id="print-challan">Print / Save PDF</button>
        ${challan.status !== 'paid' ? `<a class="btn btn-primary" href="payments.html?payFor=${encodeURIComponent(challan.id)}">Record Simulated Payment</a>` : ''}
      </div>
    </div>
    <div class="alert alert-warning">Simulated assessment challan — no real government fee or tax payment is processed.</div>
    <div class="card">
      <div class="card-header"><h3>Challan Details</h3></div>
      <dl class="detail-grid">
        ${[['Challan Number', challan.challanNumber], ['GD Reference', challan.gdNumber], ['Importer / Company', challan.importerName],
          ['NTN', challan.ntn], ['Issue Date', dateTime(challan.issueDate)], ['Due Date', date(challan.dueDate)],
          ['Status', label(challan.status)], ['Paid At', dateTime(challan.paidAt)]].map(([k, v]) => `<div class="detail-item"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v || '—')}</dd></div>`).join('')}
      </dl>
    </div>
    <div class="card mt-3" style="max-width:520px">
      <div class="card-header"><h3>Charge Breakdown (Simulated)</h3></div>
      <table class="data-table"><tbody>
        ${CHARGE_KEYS.map(k => `<tr><td>${escapeHtml(label(k))}</td><td class="text-right">${money(challan[k])}</td></tr>`).join('')}
        <tr><th>Total Payable</th><th class="text-right">${money(challan.totalPayable)}</th></tr>
      </tbody></table>
      ${payment ? `<div class="alert alert-success mt-2">Settled via simulated receipt <strong>${escapeHtml(payment.referenceNumber)}</strong> (isSimulated: true). <a href="payments.html">View receipt</a></div>` : ''}
      ${decl ? `<p class="text-muted mt-2">Declaration status: ${badge(decl.status)}</p>` : ''}
    </div>`;
  qs('#print-challan').addEventListener('click', () => printDocument(challanHtml(challan), challan.challanNumber));
}

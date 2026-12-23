import { DataService } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { transitionDeclarationStatus } from './declarations.js';
import { listChallans } from './challans.js';
import { assertPermission, can, canAccessOrg, filterByOrg } from '../utils/permissions.js';
import { generateReference, uid } from '../utils/id.js';
import { escapeHtml, qs, pageParam } from '../utils/dom.js';
import { badge, dateTime, label, money } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { confirmDialog } from '../components/modal.js';
import { receiptHtml, printDocument } from '../utils/pdf.js';

export async function generatePaymentReference() {
  const existing = await DataService.queryAll('payments', []);
  return generateReference('PMT', existing.map(p => p.referenceNumber));
}

function assertOrg(actor, record) {
  if (!canAccessOrg(actor, record.organizationId)) {
    throw Object.assign(new Error('Access denied: record belongs to another organization'), { code: 'PERMISSION_DENIED' });
  }
}

/**
 * Record a clearly labeled simulated payment for a challan.
 * outcome: 'success' | 'failed' — failure can be retried, paid challans are immutable.
 */
export async function recordSimulatedPayment(challanId, { outcome = 'success', failureReason = '', method = 'simulated_bank' } = {}, actor) {
  assertPermission(actor, 'record_payment');
  const challan = await DataService.getById('challans', challanId);
  if (!challan) throw Object.assign(new Error('Challan not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, challan);
  if (challan.status === 'paid') {
    throw Object.assign(new Error('This challan has already been settled'), { code: 'INVALID_STATE' });
  }
  const ts = new Date().toISOString();
  const referenceNumber = await generatePaymentReference();
  const failed = outcome !== 'success';
  const payment = await DataService.create('payments', {
    id: uid('pay'),
    challanId: challan.id,
    declarationId: challan.declarationId,
    organizationId: challan.organizationId,
    amount: Number(challan.totalPayable || 0),
    method,
    status: failed ? 'failed' : 'paid',
    referenceNumber: failed ? '' : referenceNumber,
    isSimulated: true,
    failureReason: failed ? (failureReason || 'Simulated payment declined') : '',
    paidAt: failed ? null : ts
  }, { actorId: actor?.id });

  if (failed) {
    await DataService.update('challans', challan.id, { status: 'failed' }, { actorId: actor?.id });
    await Notifications.notifyOrg(challan.organizationId, {
      type: 'payment_reminder', title: 'Simulated payment failed',
      message: `${challan.challanNumber}: ${payment.failureReason}. Retry is available.`,
      entityType: 'challan', entityId: challan.id
    });
    await AuditService.log({
      actor, action: 'SIMULATED_PAYMENT_FAILED', entityType: 'payment', entityId: payment.id,
      summary: `Simulated payment failed for ${challan.challanNumber}`, organizationId: challan.organizationId,
      before: { status: challan.status }, after: { status: 'failed' }, outcome: 'failure'
    });
    return payment;
  }

  await DataService.update('challans', challan.id, { status: 'paid', paidAt: ts, paymentId: payment.id }, { actorId: actor?.id });
  const decl = await DataService.getById('declarations', challan.declarationId);
  if (decl && ['challan_generated', 'flagged', 'assessment_in_progress'].includes(decl.status)) {
    await transitionDeclarationStatus(decl.id, 'payment_received', actor, {}, 'DECLARATION_PAYMENT_RECEIVED');
  }
  await Notifications.notifyOrg(challan.organizationId, {
    type: 'payment_receipt', title: 'Simulated payment received',
    message: `Receipt ${referenceNumber} recorded for ${challan.challanNumber}. No real funds transferred.`,
    entityType: 'payment', entityId: payment.id
  });
  await AuditService.log({
    actor, action: 'SIMULATED_PAYMENT_RECORDED', entityType: 'challan', entityId: challan.id,
    summary: `Recorded simulated payment ${referenceNumber} for ${challan.challanNumber}`,
    organizationId: challan.organizationId,
    before: { status: challan.status }, after: { status: 'paid', paymentId: payment.id }
  });
  return payment;
}

export async function getPayment(id, actor) {
  const record = await DataService.getById('payments', id);
  if (!record) return null;
  assertOrg(actor, record);
  return record;
}

export function filterPayments(records, filters = {}) {
  let items = [...records];
  if (filters.status) items = items.filter(p => p.status === filters.status);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(p => [p.referenceNumber, p.challanId, p.declarationId, p.method].some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function listPayments(actor, filters = {}) {
  const all = filterByOrg(await DataService.queryAll('payments', []), actor);
  return filterPayments(all, filters).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
}

export async function initPaymentsPage(user) {
  const [payments, challans] = await Promise.all([listPayments(user, {}), listChallans(user, {})]);
  const unsettled = challans.filter(c => c.status !== 'paid');
  const byChallan = Object.fromEntries(challans.map(c => [c.id, c]));
  const payFor = pageParam('payFor');
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>Payments &amp; Receipts</h1><p>Simulated settlement history and payment actions</p></div>
      <div class="page-actions"><a class="btn btn-secondary" href="challans.html">View Challans</a></div>
    </div>
    <div class="alert alert-warning"><strong>Simulated Payment (Demo):</strong> No bank integration, real account, or government payment gateway is connected. Records are marked <code>isSimulated: true</code>.</div>
    <div class="grid grid-2">
      <div class="card"><div class="card-header"><h3>Payment History (${payments.length})</h3></div>
        <div id="payment-table"></div>
      </div>
      <div class="card"><div class="card-header"><h3>Unsettled Challans (${unsettled.length})</h3></div>
        ${unsettled.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Challan</th><th>Due</th><th class="text-right">Payable</th><th>Status</th><th>Action</th></tr></thead><tbody>
          ${unsettled.map(c => `<tr data-pay="${escapeHtml(c.id)}"><td><a href="challan-detail.html?id=${encodeURIComponent(c.id)}"><strong>${escapeHtml(c.challanNumber)}</strong></a></td><td>${dateTime(c.dueDate)}</td><td class="text-right">${money(c.totalPayable)}</td><td>${badge(c.status)}</td>
            <td>${can(user, 'record_payment') ? `<button class="btn btn-success btn-sm" type="button" data-outcome="success" data-id="${escapeHtml(c.id)}">Simulate Success</button> <button class="btn btn-danger btn-sm" type="button" data-outcome="failed" data-id="${escapeHtml(c.id)}">Simulate Failure</button>` : '<span class="text-muted">Finance role required</span>'}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="empty-state">All challans settled</div>'}
      </div>
    </div>`;

  let table = null;
  const columns = [
    { key: 'referenceNumber', label: 'Receipt / ID', render: r => escapeHtml(r.referenceNumber || r.id) },
    { key: 'challanNumber', label: 'Challan', render: r => escapeHtml(byChallan[r.challanId]?.challanNumber || r.challanId) },
    { key: 'amount', label: 'Amount', class: 'text-right', render: r => money(r.amount) },
    { key: 'status', label: 'Status', render: r => badge(r.status) },
    { key: 'paidAt', label: 'Recorded At', render: r => dateTime(r.paidAt || r.createdAt) },
    { key: 'actions', label: 'Actions', sortable: false, render: r => r.status === 'paid' ? `<button type="button" class="btn btn-secondary btn-sm" data-receipt="${escapeHtml(r.id)}">Receipt</button>` : `<span class="text-muted" title="${escapeHtml(r.failureReason)}">Failed</span>` }
  ];
  function renderPayments(rows) {
    if (table) table.setRows(rows);
    else table = renderTable({ container: '#payment-table', columns, rows, pageSize: 6, emptyMessage: 'No simulated payments recorded' });
    host.querySelectorAll('[data-receipt]').forEach(btn => btn.addEventListener('click', () => {
      const p = payments.find(x => x.id === btn.dataset.receipt);
      if (p) printDocument(receiptHtml(p, byChallan[p.challanId]), `receipt-${p.referenceNumber}`);
    }));
  }
  renderPayments(payments);

  host.querySelectorAll('[data-outcome]').forEach(btn => btn.addEventListener('click', async () => {
    const outcome = btn.dataset.outcome;
    const c = byChallan[btn.dataset.id];
    const msg = outcome === 'success'
      ? `Record a SIMULATED payment of ${money(c.totalPayable)} for ${c.challanNumber}? No real funds will move.`
      : `Record a SIMULATED failure for ${c.challanNumber}? You can retry afterwards.`;
    if (!await confirmDialog({ title: 'Simulated Payment (Demo)', message: msg, confirmText: outcome === 'success' ? 'Record Success' : 'Record Failure', danger: outcome === 'failed' })) return;
    try {
      const payment = await recordSimulatedPayment(c.id, { outcome }, user);
      showToast(outcome === 'success' ? `Simulated receipt ${payment.referenceNumber} generated` : 'Simulated failure recorded; retry available', outcome === 'success' ? 'success' : 'warning');
      initPaymentsPage(user);
    } catch (err) { showToast(err.message, 'error'); }
  }));
}

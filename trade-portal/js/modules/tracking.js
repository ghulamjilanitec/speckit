import { DataService } from '../services/db-service.js';
import { getDeclaration } from './declarations.js';
import { TRACKING_STAGES } from '../config/app.config.js';
import { canAccessOrg } from '../utils/permissions.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { badge, dateTime, label, money } from '../utils/formatters.js';
import { timelineHtml } from '../components/timeline.js';

/** Resolve a user-supplied GD, challan, or payment receipt reference to a declaration. */
export async function resolveTrackingReference(query, user) {
  const q = String(query || '').trim().toLowerCase();
  if (!q) return null;
  const [declarations, challans, payments] = await Promise.all([
    DataService.queryAll('declarations', []),
    DataService.queryAll('challans', []),
    DataService.queryAll('payments', [])
  ]);
  let decl = declarations.find(d => String(d.gdNumber || '').toLowerCase() === q || d.id === q);
  if (!decl) {
    const challan = challans.find(c => String(c.challanNumber || '').toLowerCase() === q);
    if (challan) decl = declarations.find(d => d.id === challan.declarationId);
  }
  if (!decl) {
    const payment = payments.find(p => String(p.referenceNumber || '').toLowerCase() === q);
    if (payment) {
      const challan = challans.find(c => c.id === payment.challanId);
      decl = declarations.find(d => d.id === (challan?.declarationId || payment.declarationId));
    }
  }
  if (!decl || !canAccessOrg(user, decl.organizationId)) return null;
  return getDeclaration(decl.id, user);
}

/**
 * Construct a timeline from persisted declaration, assessment, challan,
 * payment and audit records. Approved/Released require an explicit authorized action.
 */
export async function buildTrackingTimeline(declarationId, user) {
  const decl = await getDeclaration(declarationId, user);
  if (!decl) return null;
  const [challans, assessments, auditLogs] = await Promise.all([
    DataService.queryAll('challans', [{ field: 'declarationId', op: '==', value: declarationId }]),
    DataService.queryAll('assessments', [{ field: 'declarationId', op: '==', value: declarationId }]),
    DataService.queryAll('auditLogs', [{ field: 'entityId', op: '==', value: declarationId }])
  ]);
  const challanIds = challans.map(c => c.id);
  const payments = challanIds.length
    ? (await DataService.queryAll('payments', [])).filter(p => challanIds.includes(p.challanId))
    : [];
  const actions = new Set(auditLogs.filter(a => a.outcome === 'success').map(a => a.action));
  const hasAuthAction = (...names) => names.some(n => actions.has(n));
  const paidPayment = payments.find(p => p.status === 'paid');
  const docsRequested = assessments.some(a => (a.requestedDocuments || []).length > 0);

  const evidence = {
    'Draft Created': { done: Boolean(decl.createdAt), timestamp: decl.createdAt, detail: 'Draft declaration created' },
    'Declaration Submitted': { done: Boolean(decl.submittedAt), timestamp: decl.submittedAt, detail: 'Declaration submitted for processing' },
    'Documents Under Review': {
      done: hasAuthAction('DOCUMENTS_UNDER_REVIEW', 'DOCUMENT_REVIEW_STARTED') || docsRequested || ['documents_under_review', 'assessment_in_progress', 'challan_generated', 'payment_received', 'customs_review', 'approved', 'released'].includes(decl.status),
      timestamp: assessments[0]?.createdAt, detail: docsRequested ? 'Supporting documents requested' : 'Document review status recorded'
    },
    'Assessment in Progress': {
      done: assessments.length > 0 || hasAuthAction('ASSESSMENT_STARTED', 'ASSESSMENT_RECORDED') || ['assessment_in_progress', 'challan_generated', 'payment_received', 'customs_review', 'approved', 'released'].includes(decl.status),
      timestamp: assessments[0]?.createdAt, detail: assessments.length ? `Assessment: ${label(assessments[0].status)}` : 'Assessment stage recorded'
    },
    'Challan Generated': {
      done: challans.length > 0, timestamp: challans[0]?.issueDate,
      detail: challans.length ? `${challans[0].challanNumber} · ${money(challans[0].totalPayable)}` : ''
    },
    'Payment Received': {
      done: Boolean(paidPayment) || hasAuthAction('SIMULATED_PAYMENT_RECORDED'),
      timestamp: paidPayment?.paidAt, detail: paidPayment ? `Simulated receipt ${paidPayment.referenceNumber}` : 'Awaiting simulated payment'
    },
    'Customs Review': {
      done: hasAuthAction('CUSTOMS_REVIEW_STARTED', 'DECLARATION_APPROVED', 'DECLARATION_RELEASED'),
      timestamp: auditLogs.find(a => a.action === 'CUSTOMS_REVIEW_STARTED')?.timestamp || decl.approvedAt,
      detail: 'Authorized customs review action recorded'
    },
    'Approved': {
      done: hasAuthAction('DECLARATION_APPROVED') && ['approved', 'released'].includes(decl.status),
      timestamp: decl.approvedAt, detail: 'Authorized approval action recorded'
    },
    'Released': {
      done: hasAuthAction('DECLARATION_RELEASED') && decl.status === 'released',
      timestamp: auditLogs.find(a => a.action === 'DECLARATION_RELEASED')?.timestamp,
      detail: 'Authorized release action recorded'
    }
  };

  let seenCurrent = false;
  const stages = TRACKING_STAGES.map(stageName => {
    const e = evidence[stageName];
    const isDone = Boolean(e?.done);
    let state = 'pending';
    if (isDone) state = 'done';
    else if (!seenCurrent) { state = 'current'; seenCurrent = true; }
    return { label: stageName, state, timestamp: e?.timestamp || '', detail: e?.detail || '' };
  });
  const events = [...auditLogs].sort((a, b) => (b.timestamp || '') < (a.timestamp || '') ? -1 : 1)
    .map(a => ({ timestamp: a.timestamp, label: a.summary, detail: `${label(a.actorRole)} · ${a.outcome}`, outcome: a.outcome }));
  return { declaration: decl, challans, payments, assessments, auditLogs, stages, events };
}

export async function initTrackingPage(user) {
  const q = qs('#global-search-input')?.value.trim() || new URLSearchParams(location.search).get('q') || '';
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>Declaration Tracking</h1><p>Search by GD number, challan number or simulated receipt reference</p></div>
    </div>
    <div class="card">
      <form id="track-form" class="table-toolbar" role="search">
        <label class="sr-only" for="track-q">Reference number</label>
        <input id="track-q" type="search" placeholder="e.g. GD-2026-001004" value="${escapeHtml(q)}" required style="min-width:260px">
        <button class="btn btn-primary" type="submit">Track</button>
      </form>
      <div id="track-result"></div>
    </div>`;

  async function show(query) {
    const resultHost = qs('#track-result');
    if (!query.trim()) {
      resultHost.innerHTML = '<div class="empty-state"><strong>Enter a reference</strong><span>Tracking shows only recorded events for your organization.</span></div>';
      return;
    }
    const decl = await resolveTrackingReference(query, user);
    if (!decl) {
      resultHost.innerHTML = '<div class="empty-state"><strong>Reference not found</strong><span>Check the number or confirm it belongs to your organization.</span></div>';
      return;
    }
    const data = await buildTrackingTimeline(decl.id, user);
    resultHost.innerHTML = `
      <div class="page-header" style="margin-top:10px">
        <div><h2 style="margin:0">${escapeHtml(decl.gdNumber)}</h2><p>${escapeHtml(label(decl.declarationType))} · ${badge(decl.status)} · ${escapeHtml(decl.companyName || '')}</p></div>
        <div class="page-actions"><a class="btn btn-secondary btn-sm" href="declaration-detail.html?id=${encodeURIComponent(decl.id)}">View Declaration</a></div>
      </div>
      ${decl.rejectionReason ? `<div class="alert alert-danger"><strong>Rejected:</strong> ${escapeHtml(decl.rejectionReason)}</div>` : ''}
      ${['flagged', 'rejected'].includes(decl.status) ? `<div class="alert alert-warning">Current status: <strong>${escapeHtml(label(decl.status))}</strong>. Subsequent stages are not marked complete.</div>` : ''}
      <div class="grid grid-2">
        <div><h3 style="font-size:15px">Progress Timeline</h3>${timelineHtml(data.stages)}</div>
        <div><h3 style="font-size:15px">Recorded Events</h3>
          ${data.events.length ? `<ul class="timeline">${data.events.map(ev => `<li class="${ev.outcome === 'failure' || ev.outcome === 'denied' ? 'current' : 'done'}"><strong>${escapeHtml(ev.label)}</strong><span>${dateTime(ev.timestamp)} · ${escapeHtml(ev.detail)}</span></li>`).join('')}</ul>` : '<div class="empty-state">No audit events recorded</div>'}
        </div>
      </div>`;
  }
  qs('#track-form').addEventListener('submit', e => { e.preventDefault(); show(qs('#track-q').value); });
  await show(q);
}

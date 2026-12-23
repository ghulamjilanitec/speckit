import { DataService } from '../services/db-service.js';
import { filterByOrg } from '../utils/permissions.js';
import { date, dateTime, money, badge, number, monthKey } from '../utils/formatters.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { showToast } from '../components/toast.js';

const PENDING_DECL = ['draft', 'submitted', 'documents_under_review', 'assessment_in_progress', 'challan_generated', 'customs_review', 'flagged'];
const UNSETTLED_CHALLAN = ['unpaid', 'pending', 'overdue', 'failed'];

export function computeDashboardStats({ declarations = [], challans = [], payments = [], documents = [] }) {
  const imports = declarations.filter(d => d.declarationType === 'import');
  const exports = declarations.filter(d => d.declarationType === 'export');
  const statusCounts = {};
  for (const d of declarations) statusCounts[d.status] = (statusCounts[d.status] || 0) + 1;
  const months = {};
  for (const d of declarations) {
    const key = monthKey(d.createdAt || d.submittedAt || d.shipmentDate);
    if (!key) continue;
    months[key] = months[key] || { label: key, import: 0, export: 0 };
    months[key][d.declarationType === 'import' ? 'import' : 'export']++;
  }
  const monthly = Object.values(months).sort((a, b) => a.label.localeCompare(b.label)).slice(-6);
  return {
    totalImports: imports.length,
    totalExports: exports.length,
    pendingDeclarations: declarations.filter(d => PENDING_DECL.includes(d.status)).length,
    approvedDeclarations: declarations.filter(d => ['approved', 'released'].includes(d.status)).length,
    rejectedDeclarations: declarations.filter(d => d.status === 'rejected').length,
    pendingPayments: challans.filter(c => UNSETTLED_CHALLAN.includes(c.status)).length,
    generatedChallans: challans.length,
    pendingDocuments: documents.filter(d => ['uploaded', 'under_review'].includes(d.status)).length,
    statusCounts,
    monthly,
    totalPayable: challans.reduce((s, c) => s + Number(c.totalPayable || 0), 0),
    totalCollected: payments.filter(p => p.status === 'paid').reduce((s, p) => s + Number(p.amount || 0), 0)
  };
}

function chartHtml(monthly) {
  if (!monthly.length) return '<div class="empty-state" style="padding:20px">No declaration activity yet</div>';
  const max = Math.max(1, ...monthly.map(m => Math.max(m.import, m.export)));
  return `<div class="chart">${monthly.map(m => `<div class="chart-col" title="${m.label}: ${m.import} import, ${m.export} export">
      <span class="chart-value">${m.import + m.export}</span>
      <div style="display:flex;gap:3px;align-items:flex-end;height:100%;width:100%;justify-content:center">
        <div class="chart-bar" style="height:${Math.max(3, (m.import / max) * 100)}%"></div>
        <div class="chart-bar secondary" style="height:${Math.max(3, (m.export / max) * 100)}%"></div>
      </div>
      <span class="chart-label">${m.label.slice(5)}</span>
    </div>`).join('')}</div>
    <div class="chart-legend"><span><i class="legend-dot" style="background:var(--blue-600)"></i>Imports</span><span><i class="legend-dot" style="background:var(--green-600)"></i>Exports</span></div>`;
}
function statusChartHtml(counts) {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (!entries.length) return '<div class="empty-state" style="padding:20px">No declarations yet</div>';
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return `<div class="chart">${entries.map(([status, count]) => `<div class="chart-col" title="${escapeHtml(status)}: ${count}">
    <span class="chart-value">${count}</span>
    <div class="chart-bar" style="height:${Math.max(4, (count / max) * 100)}%"></div>
    <span class="chart-label">${escapeHtml(status.replace(/_/g, ' ').slice(0, 10))}</span>
  </div>`).join('')}</div>`;
}

export async function initDashboardPage(user) {
  const [allDeclarations, allChallans, allPayments, allDocuments, allAudits, allNotifications] = await Promise.all([
    DataService.queryAll('declarations', []), DataService.queryAll('challans', []),
    DataService.queryAll('payments', []), DataService.queryAll('documents', []),
    DataService.queryAll('auditLogs', []), DataService.queryAll('notifications', [])
  ]);
  const declarations = filterByOrg(allDeclarations, user).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
  const challans = filterByOrg(allChallans, user);
  const payments = filterByOrg(allPayments, user).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
  const documents = filterByOrg(allDocuments, user);
  const audits = filterByOrg(allAudits, user).sort((a, b) => (b.timestamp || '') < (a.timestamp || '') ? -1 : 1).slice(0, 8);
  const notifications = allNotifications.filter(n => (!n.userId || n.userId === user.id) && (n.organizationId === user.organizationId || !n.organizationId))
    .sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1).slice(0, 5);
  const stats = computeDashboardStats({ declarations, challans, payments, documents });
  const overdue = challans.filter(c => c.status === 'overdue' || (['unpaid', 'pending'].includes(c.status) && c.dueDate && new Date(c.dueDate) < new Date()));

  qs('#page-body').innerHTML = `
    <div class="page-header">
      <div><h1>Dashboard</h1><p>Operational overview based on recorded data${user.organizationId ? ' for your organization' : ' across all organizations'}</p></div>
      <div class="page-actions">
        <a class="btn btn-primary" href="declaration-new.html">+ New Declaration</a>
        <a class="btn btn-secondary" href="tracking.html">Track Reference</a>
      </div>
    </div>
    ${overdue.length ? `<div class="alert alert-danger"><strong>Important Alert:</strong> ${overdue.length} challan${overdue.length === 1 ? '' : 's'} overdue or past due date. <a href="challans.html">Review challans</a></div>` : ''}
    <div class="grid grid-4">
      <div class="kpi-card kpi-blue"><div class="kpi-label">Total Import Declarations</div><div class="kpi-value">${number(stats.totalImports)}</div></div>
      <div class="kpi-card kpi-blue"><div class="kpi-label">Total Export Declarations</div><div class="kpi-value">${number(stats.totalExports)}</div></div>
      <div class="kpi-card kpi-amber"><div class="kpi-label">Pending Declarations</div><div class="kpi-value">${number(stats.pendingDeclarations)}</div></div>
      <div class="kpi-card kpi-green"><div class="kpi-label">Approved Declarations</div><div class="kpi-value">${number(stats.approvedDeclarations)}</div></div>
      <div class="kpi-card kpi-red"><div class="kpi-label">Rejected Declarations</div><div class="kpi-value">${number(stats.rejectedDeclarations)}</div></div>
      <div class="kpi-card kpi-red"><div class="kpi-label">Pending Payments</div><div class="kpi-value">${number(stats.pendingPayments)}</div></div>
      <div class="kpi-card kpi-blue"><div class="kpi-label">Generated Challans</div><div class="kpi-value">${number(stats.generatedChallans)}</div></div>
      <div class="kpi-card kpi-amber"><div class="kpi-label">Pending Documents</div><div class="kpi-value">${number(stats.pendingDocuments)}</div></div>
    </div>
    <div class="grid grid-2 mt-3">
      <div class="card"><div class="card-header"><h3>Monthly Import / Export Statistics</h3><a href="reports.html">Full reports</a></div>${chartHtml(stats.monthly)}</div>
      <div class="card"><div class="card-header"><h3>Declaration Status Chart</h3></div>${statusChartHtml(stats.statusCounts)}</div>
    </div>
    <div class="grid grid-2 mt-3">
      <div class="card"><div class="card-header"><h3>Recent Declarations</h3><a href="declarations.html">View all</a></div>
        ${declarations.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>GD Number</th><th>Type</th><th>Status</th><th class="text-right">Customs Value</th></tr></thead><tbody>
          ${declarations.slice(0, 6).map(d => `<tr><td><a href="declaration-detail.html?id=${encodeURIComponent(d.id)}">${escapeHtml(d.gdNumber)}</a></td><td>${escapeHtml(d.declarationType)}</td><td>${badge(d.status)}</td><td class="text-right">${money(d.customsValue, d.currency)}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="empty-state">No declarations recorded</div>'}
      </div>
      <div class="card"><div class="card-header"><h3>Payment History</h3><a href="payments.html">View all</a></div>
        ${payments.length ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>Receipt</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>
          ${payments.slice(0, 6).map(p => `<tr><td>${escapeHtml(p.referenceNumber)}</td><td>${money(p.amount)}</td><td>${badge(p.status)}</td><td>${date(p.paidAt || p.createdAt)}</td></tr>`).join('')}
        </tbody></table></div>` : '<div class="empty-state">No payments recorded</div>'}
        <p class="text-muted mt-2" style="font-size:12px">Collected (simulated): <strong>${money(stats.totalCollected)}</strong> · Outstanding: <strong>${money(stats.totalPayable - stats.totalCollected)}</strong></p>
      </div>
    </div>
    <div class="grid grid-2 mt-3">
      <div class="card"><div class="card-header"><h3>Recent Activity</h3></div>
        ${audits.length ? `<ul class="timeline">${audits.map(a => `<li class="done"><strong>${escapeHtml(a.summary)}</strong><span>${dateTime(a.timestamp)} · ${escapeHtml(a.actorRole)} · ${escapeHtml(a.outcome)}</span></li>`).join('')}</ul>` : '<div class="empty-state">No activity recorded</div>'}
      </div>
      <div>
        <div class="card"><div class="card-header"><h3>Quick Actions</h3></div>
          <div class="quick-actions">
            <a class="btn btn-primary" href="declaration-new.html">Create GD</a>
            <a class="btn btn-secondary" href="challans.html">Generate Challan</a>
            <a class="btn btn-secondary" href="documents.html">Upload Document</a>
            <a class="btn btn-secondary" href="lpco.html">Apply for LPCO</a>
            <a class="btn btn-secondary" href="tracking.html">Track Status</a>
          </div>
        </div>
        <div class="card mt-2"><div class="card-header"><h3>Notifications &amp; Alerts</h3><a href="support.html">Get support</a></div>
          ${notifications.length ? notifications.map(n => `<div class="alert ${n.type === 'payment_reminder' ? 'alert-danger' : 'alert-info'}" style="margin-bottom:8px"><strong>${escapeHtml(n.title)}</strong>: ${escapeHtml(n.message)}</div>`).join('') : '<div class="empty-state">You are up to date</div>'}
        </div>
      </div>
    </div>`;
  qs('[data-notif-refresh]')?.addEventListener('click', () => showToast('Notifications are up to date', 'success'));
}

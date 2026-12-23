import { DataService } from '../services/db-service.js';
import { filterByOrg } from '../utils/permissions.js';
import { toCsv } from '../utils/csv.js';
import { tradeSummaryHtml, printDocument } from '../utils/pdf.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { badge, date, label, money, monthKey } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';

export const REPORT_TYPES = {
  declarations: 'All Declarations',
  imports: 'Import Declarations',
  exports: 'Export Declarations',
  duties: 'Duties & Charges',
  challans: 'Challans',
  payments: 'Simulated Payments',
  pending_applications: 'Pending Applications',
  approved_applications: 'Approved Applications',
  monthly_trade_summary: 'Monthly Trade Summary'
};

function declarationRows(declarations) {
  return declarations.map(d => ({
    reference: d.gdNumber,
    type: d.declarationType,
    status: d.status,
    value: Number(d.customsValue || 0),
    currency: d.currency || 'PKR',
    date: d.createdAt || d.submittedAt || '',
    organizationId: d.organizationId,
    gdNumber: d.gdNumber,
    declarationType: d.declarationType,
    createdAt: d.createdAt
  }));
}
function challanRows(challans) {
  return challans.map(c => ({
    reference: c.challanNumber,
    type: 'challan',
    status: c.status,
    value: Number(c.totalPayable || 0),
    currency: 'PKR',
    date: c.issueDate || c.createdAt || '',
    organizationId: c.organizationId,
    challanNumber: c.challanNumber,
    createdAt: c.issueDate || c.createdAt
  }));
}
function paymentRows(payments) {
  return payments.map(p => ({
    reference: p.referenceNumber || p.id,
    type: 'simulated_payment',
    status: p.status,
    value: Number(p.amount || 0),
    currency: 'PKR',
    date: p.paidAt || p.createdAt || '',
    organizationId: p.organizationId,
    createdAt: p.paidAt || p.createdAt
  }));
}
function lpcoRows(lpcos) {
  return lpcos.map(a => ({
    reference: a.applicationNumber,
    type: a.type,
    status: a.status,
    value: 0,
    currency: 'PKR',
    date: a.createdAt || a.submittedAt || '',
    organizationId: a.organizationId,
    applicationNumber: a.applicationNumber,
    createdAt: a.createdAt
  }));
}
function monthlyRows(declarations) {
  const groups = {};
  for (const d of declarations) {
    const key = monthKey(d.createdAt || d.submittedAt);
    if (!key) continue;
    groups[key] = groups[key] || { reference: key, type: 'monthly', status: 'summary', value: 0, currency: 'PKR', date: `${key}-01T00:00:00Z`, organizationId: '', createdAt: `${key}-01T00:00:00Z` };
    groups[key].value += Number(d.customsValue || 0);
  }
  return Object.values(groups).sort((a, b) => a.reference.localeCompare(b.reference));
}

export function filterReportRows(rows, filters = {}) {
  let items = [...rows];
  if (filters.fromDate) items = items.filter(r => String(r.date || '').slice(0, 10) >= filters.fromDate);
  if (filters.toDate) items = items.filter(r => String(r.date || '').slice(0, 10) <= filters.toDate);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(r => [r.reference, r.type, r.status, r.organizationId].some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function buildReport(type, filters = {}, actor) {
  if (!REPORT_TYPES[type]) throw Object.assign(new Error('Unknown report type'), { code: 'VALIDATION_FAILED' });
  const [allDeclarations, allChallans, allPayments, allLpcos] = await Promise.all([
    DataService.queryAll('declarations', []), DataService.queryAll('challans', []),
    DataService.queryAll('payments', []), DataService.queryAll('lpcoApplications', [])
  ]);
  const declarations = filterByOrg(allDeclarations, actor);
  const challans = filterByOrg(allChallans, actor);
  const payments = filterByOrg(allPayments, actor);
  const lpcos = filterByOrg(allLpcos, actor);

  let rows = [];
  if (type === 'declarations') rows = declarationRows(declarations);
  else if (type === 'imports') rows = declarationRows(declarations.filter(d => d.declarationType === 'import'));
  else if (type === 'exports') rows = declarationRows(declarations.filter(d => d.declarationType === 'export'));
  else if (type === 'duties' || type === 'challans') rows = challanRows(challans);
  else if (type === 'payments') rows = paymentRows(payments);
  else if (type === 'pending_applications') rows = lpcoRows(lpcos.filter(a => ['draft', 'submitted', 'under_review'].includes(a.status)));
  else if (type === 'approved_applications') rows = [...lpcoRows(lpcos.filter(a => a.status === 'approved')), ...declarationRows(declarations.filter(d => ['approved', 'released'].includes(d.status)))];
  else if (type === 'monthly_trade_summary') rows = monthlyRows(declarations);

  rows = filterReportRows(rows, filters).sort((a, b) => (b.date || '') < (a.date || '') ? -1 : 1);
  const totals = {
    count: rows.length,
    value: Math.round(rows.reduce((sum, r) => sum + Number(r.value || 0), 0) * 100) / 100
  };
  return { title: REPORT_TYPES[type], type, rows, totals };
}

const CSV_COLUMNS = [
  ['Reference', r => r.reference], ['Type', r => label(r.type)], ['Status', r => label(r.status)],
  ['Value', r => r.value], ['Currency', r => r.currency || 'PKR'], ['Date', r => String(r.date || '').slice(0, 10)],
  ['Organization ID', r => r.organizationId || '']
];
export async function buildReportCsv(type, filters = {}, actor) {
  const report = await buildReport(type, filters, actor);
  const flat = report.rows.map(r => Object.fromEntries(CSV_COLUMNS.map(([key, get]) => [key, get(r)])));
  return toCsv(flat, CSV_COLUMNS.map(([h]) => h));
}
export const exportReportCsv = buildReportCsv;

export async function initReportsPage(user) {
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header"><div><h1>Reports &amp; Analytics</h1><p>Data-backed reports with filters, CSV export and print/PDF output</p></div></div>
    <div class="card">
      <div class="form-row-3">
        <div class="form-group"><label for="rep-type">Report Type *</label>
          <select id="rep-type">${Object.entries(REPORT_TYPES).map(([k, v]) => `<option value="${k}">${escapeHtml(v)}</option>`).join('')}</select></div>
        <div class="form-group"><label for="rep-from">From Date</label><input id="rep-from" type="date"></div>
        <div class="form-group"><label for="rep-to">To Date</label><input id="rep-to" type="date"></div>
      </div>
      <div class="table-toolbar">
        <label class="sr-only" for="rep-q">Search report</label>
        <input id="rep-q" type="search" placeholder="Search reference, status...">
        <button class="btn btn-primary" type="button" id="rep-csv">Export CSV</button>
        <button class="btn btn-secondary" type="button" id="rep-print">Print / Save PDF</button>
      </div>
      <div class="grid grid-2 mb-2">
        <div class="kpi-card kpi-blue"><div class="kpi-label">Matching Records</div><div class="kpi-value" id="rep-count">0</div></div>
        <div class="kpi-card kpi-green"><div class="kpi-label">Total Value (PKR)</div><div class="kpi-value" id="rep-value">PKR 0</div></div>
      </div>
      <div id="rep-table"></div>
    </div>`;

  let table = null;
  async function refresh() {
    const filters = { fromDate: qs('#rep-from').value, toDate: qs('#rep-to').value, q: qs('#rep-q').value.trim() };
    const report = await buildReport(qs('#rep-type').value, filters, user);
    qs('#rep-count').textContent = String(report.totals.count);
    qs('#rep-value').textContent = money(report.totals.value);
    const columns = [
      { key: 'reference', label: 'Reference' },
      { key: 'type', label: 'Type', render: r => escapeHtml(label(r.type)) },
      { key: 'status', label: 'Status', render: r => badge(r.status) },
      { key: 'value', label: 'Value', class: 'text-right', render: r => money(r.value, r.currency) },
      { key: 'date', label: 'Date', render: r => date(r.date) }
    ];
    if (table) table.setRows(report.rows);
    else table = renderTable({ container: '#rep-table', columns, rows: report.rows, pageSize: 10, emptyMessage: 'No records match your report filters' });
    qs('#rep-csv').onclick = async () => {
      const csv = await exportReportCsv(report.type, filters, user);
      const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href; a.download = `tradeport-${report.type}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
      showToast('CSV exported', 'success');
    };
    qs('#rep-print').onclick = () => printDocument(tradeSummaryHtml(report.title, report.rows, report.totals), `tradeport-${report.type}`);
  }
  ['#rep-type', '#rep-from', '#rep-to', '#rep-q'].forEach(s => qs(s).addEventListener('input', refresh));
  await refresh();
}

import { DataService } from '../../js/services/db-service.js';
import { computeDashboardStats } from '../../js/modules/dashboard.js';
import { REPORT_TYPES, buildReport, buildReportCsv } from '../../js/modules/reports.js';

export default async function run({ assert }) {
  const admin = await DataService.getById('users', 'u_admin');
  const importer = await DataService.getById('users', 'u_importer');

  const [declarations, challans, payments, documents] = await Promise.all([
    DataService.queryAll('declarations', []), DataService.queryAll('challans', []),
    DataService.queryAll('payments', []), DataService.queryAll('documents', [])
  ]);
  const stats = computeDashboardStats({ declarations, challans, payments, documents });
  assert.equal(stats.totalImports, declarations.filter(d => d.declarationType === 'import').length, 'import KPI matches stored records');
  assert.equal(stats.totalExports, declarations.filter(d => d.declarationType === 'export').length, 'export KPI matches stored records');
  assert.equal(stats.approvedDeclarations, declarations.filter(d => ['approved', 'released'].includes(d.status)).length, 'approved KPI matches stored records');
  assert.equal(stats.generatedChallans, challans.length, 'challan KPI matches stored records');
  assert.equal(stats.pendingPayments, challans.filter(c => ['unpaid', 'pending', 'overdue', 'failed'].includes(c.status)).length, 'pending payment KPI matches stored records');
  assert.equal(stats.monthly.reduce((s, m) => s + m.import + m.export, 0), declarations.filter(d => d.createdAt).length, 'monthly chart totals equal stored declarations');

  assert.equal(Object.keys(REPORT_TYPES).length, 9, 'nine report types available');
  const imports = await buildReport('imports', {}, admin);
  assert.equal(imports.rows.length, declarations.filter(d => d.declarationType === 'import').length, 'import report row parity');
  assert.equal(imports.totals.value, imports.rows.reduce((s, r) => s + Number(r.value || 0), 0), 'report total equals filtered row values');

  const orgReport = await buildReport('declarations', {}, importer);
  assert.ok(orgReport.rows.every(r => r.organizationId === 'org_harbor'), 'reports respect organization isolation');

  const filtered = await buildReport('declarations', { fromDate: '2026-12-01', toDate: '2026-12-31' }, admin);
  assert.ok(filtered.rows.every(r => String(r.date || '').slice(0, 10) >= '2026-12-01' && String(r.date || '').slice(0, 10) <= '2026-12-31'), 'date filter applied');
  const none = await buildReport('declarations', { q: 'NON-EXISTENT-REFERENCE-XYZ' }, admin);
  assert.equal(none.rows.length, 0, 'empty state dataset for no matches');
  assert.equal(none.totals.count, 0, 'empty totals zero');

  const csv = await buildReportCsv('declarations', {}, admin);
  assert.ok(csv.startsWith('"Reference"'), 'CSV header row present');
  assert.ok(csv.includes('GD-2026-001001'), 'CSV contains stored declaration data');
  const allDeclsReport = await buildReport('declarations', {}, admin);
  assert.equal(csv.split('\r\n').length, allDeclsReport.rows.length + 1, 'CSV row parity');

  for (const type of Object.keys(REPORT_TYPES)) {
    assert.ok(Array.isArray((await buildReport(type, {}, admin)).rows), `${type} report builds`);
  }
}

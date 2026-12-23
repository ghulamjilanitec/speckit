import { DataService } from '../../js/services/db-service.js';
import { generateChallan, calculateChallanTotals, evaluateOverdueChallans, getChallan, listChallans } from '../../js/modules/challans.js';
import { recordSimulatedPayment, listPayments } from '../../js/modules/payments.js';
import { createDraft, submitDeclaration } from '../../js/modules/declarations.js';

export default async function run({ assert }) {
  const finance = await DataService.getById('users', 'u_finance');
  const importer = await DataService.getById('users', 'u_importer');
  const exporter = await DataService.getById('users', 'u_exporter');

  const draft = await createDraft({
    declarationType: 'import', importerExporterName: 'Ayesha Khan', ntn: '3124567-9',
    cnic: '35201-1234567-1', companyName: 'Harborline Imports (Pvt.) Ltd.',
    address: '42 Dockside Avenue, Karachi', countryOfOrigin: 'CN', countryOfDestination: 'PK',
    portOfLoading: 'Shanghai', portOfDischarge: 'Karachi', currency: 'PKR',
    freightCharges: 0, insuranceCharges: 0, additionalCharges: 0
  }, [{ hsCode: '8471.3000', goodsDescription: 'Test units', quantity: 2, unit: 'PCS', unitPrice: 100000 }], importer);
  const submitted = await submitDeclaration(draft.id, importer);
  const declarationId = submitted.id;

  const charges = {
    dutyAmount: 10000, salesTax: 6000, additionalCustomsDuty: 2000,
    regulatoryDuty: 1000, otherCharges: 500,
    dueDate: '2027-01-15T00:00:00Z'
  };
  assert.equal(calculateChallanTotals(charges), 19500, 'challan charge breakdown total');
  await assert.throws(() => generateChallan('decl_1006', charges, finance), 'draft GD cannot generate challan');
  await assert.throws(() => generateChallan('decl_1005', charges, finance), 'other-org GD cannot generate challan');
  await assert.throws(() => generateChallan('decl_1005', charges, importer), 'non-finance role denied challan generation');

  const challan = await generateChallan(declarationId, charges, finance);
  assert.ok(/^CH-\d{4}-\d{6}$/.test(challan.challanNumber), 'unique CH reference format');
  assert.equal(challan.totalPayable, 19500, 'challan total persisted');
  assert.equal(challan.status, 'unpaid', 'new challan starts unpaid');
  const decl = await DataService.getById('declarations', declarationId);
  assert.equal(decl.status, 'challan_generated', 'declaration status synchronized');

  // Simulated failure then success
  const failed = await recordSimulatedPayment(challan.id, { outcome: 'failed', failureReason: 'Simulated bank timeout' }, finance);
  assert.equal(failed.status, 'failed', 'failed simulated payment recorded');
  assert.equal(failed.isSimulated, true, 'payment flagged as simulated');
  assert.ok(failed.failureReason, 'failure reason recorded');
  const retry = await recordSimulatedPayment(challan.id, { outcome: 'success' }, finance);
  assert.equal(retry.status, 'paid', 'retry simulated payment succeeded');
  assert.ok(retry.referenceNumber, 'receipt reference generated');
  assert.equal((await DataService.getById('challans', challan.id)).status, 'paid', 'challan marked paid');
  assert.equal((await DataService.getById('declarations', declarationId)).status, 'payment_received', 'declaration moved to payment_received');
  await assert.throws(() => recordSimulatedPayment(challan.id, { outcome: 'success' }, finance), 'duplicate settlement blocked');

  // Overdue evaluation uses stored dueDate
  const overdueUpdates = await evaluateOverdueChallans();
  assert.ok(Array.isArray(overdueUpdates), 'overdue evaluation returns updated challans');
  assert.equal((await getChallan(challan.id, finance)).status, 'paid', 'paid challan never marked overdue');

  // Org isolation on reads and lists
  await assert.throws(() => getChallan(challan.id, exporter), 'other-org challan read denied');
  const financeChallans = await listChallans(finance, {});
  assert.ok(financeChallans.every(c => c.organizationId === 'org_harbor'), 'challan list org-scoped');
  const payments = await listPayments(importer, {});
  assert.ok(payments.every(p => p.organizationId === 'org_harbor'), 'payment list org-scoped');
}

import { DataService } from '../../js/services/db-service.js';
import {
  calculateTotals, generateGdNumber, createDraft, updateDraft,
  submitDeclaration, getDeclaration, listDeclarations
} from '../../js/modules/declarations.js';

export default async function run({ assert }) {
  const importer = await DataService.getById('users', 'u_importer');
  const exporter = await DataService.getById('users', 'u_exporter');
  const items = [
    { hsCode: '8471.3000', goodsDescription: 'Test machines', quantity: 2, unit: 'PCS', unitPrice: 100000, totalValue: 200000 },
    { hsCode: '8483.4000', goodsDescription: 'Gear boxes', quantity: 10, unit: 'PCS', unitPrice: 5000, totalValue: 50000 }
  ];
  const totals = calculateTotals(items, { freightCharges: 10000, insuranceCharges: 2000, additionalCharges: 1000 });
  assert.equal(totals.totalGoodsValue, 250000, 'line totals summed');
  assert.equal(totals.customsValue, 263000, 'customs value includes freight/insurance/additional');

  const gdNumber = await generateGdNumber();
  assert.ok(/^GD-\d{4}-\d{6}$/.test(gdNumber), 'unique GD reference format');

  const payload = {
    gdNumber, declarationType: 'import', importerExporterName: 'Ayesha Khan', ntn: '3124567-9',
    cnic: '35201-1234567-1', companyName: 'Harborline Imports (Pvt.) Ltd.',
    address: '42 Dockside Avenue, Karachi', countryOfOrigin: 'CN', countryOfDestination: 'PK',
    portOfLoading: 'Shanghai', portOfDischarge: 'Karachi', currency: 'PKR',
    freightCharges: 10000, insuranceCharges: 2000, additionalCharges: 1000,
    additionalInformation: 'Smoke test declaration'
  };
  const draft = await createDraft(payload, items, importer);
  assert.equal(draft.status, 'draft', 'new GD starts as draft');
  assert.equal(draft.gdNumber, gdNumber, 'GD reference assigned');
  assert.equal(draft.customsValue, 263000, 'draft customs value calculated');

  const updated = await updateDraft(draft.id, { freightCharges: 15000 }, importer);
  assert.equal(updated.customsValue, 268000, 'draft recalculates after edit');

  // Invalid submission blocked (missing required fields on an empty draft)
  const badDraft = await createDraft({ declarationType: 'import' }, [], importer);
  await assert.throws(() => submitDeclaration(badDraft.id, importer), 'invalid draft submission blocked');

  const submitted = await submitDeclaration(draft.id, importer);
  assert.equal(submitted.status, 'submitted', 'valid draft submitted');
  assert.ok(submitted.submittedAt, 'submission timestamp recorded');
  const detail = await getDeclaration(draft.id, importer);
  assert.equal(detail.items.length, 2, 'line items persisted and loaded');

  // Org isolation
  await assert.throws(() => getDeclaration(draft.id, exporter), 'other-org declaration access denied');
  const own = await listDeclarations(exporter, {});
  assert.ok(own.every(d => d.organizationId === 'org_crescent'), 'list filtered to own organization');
  const filtered = await listDeclarations(importer, { status: 'submitted' });
  assert.ok(filtered.every(d => d.status === 'submitted'), 'status filter applied');
}

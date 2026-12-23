import { DataService } from '../../js/services/db-service.js';
import { uploadAndAttach, listDocuments, getDocument, reviewDocument } from '../../js/modules/documents.js';
import { createLpcoApplication, submitLpco, reviewLpco, listLpco, getLpco } from '../../js/modules/lpco.js';

function mockFile(name, type, size) { return { name, type, size }; }

export default async function run({ assert, appConfig }) {
  const importer = await DataService.getById('users', 'u_importer');
  const exporter = await DataService.getById('users', 'u_exporter');
  const docOfficer = await DataService.getById('users', 'u_document');

  const validFile = mockFile('invoice.pdf', 'application/pdf', 1024);
  const doc = await uploadAndAttach(validFile, { linkedType: 'declaration', linkedId: 'decl_1004', documentType: 'invoice' }, importer);
  assert.equal(doc.fileName, 'invoice.pdf', 'valid PDF uploaded');
  assert.equal(doc.organizationId, 'org_harbor', 'document org-scoped to uploader');
  assert.equal(doc.status, 'uploaded', 'document starts uploaded');
  assert.equal((await getDocument(doc.id, importer)).id, doc.id, 'owner can read document');
  await assert.throws(() => getDocument(doc.id, exporter), 'other-org document access denied');

  await assert.throws(() => uploadAndAttach(mockFile('malware.exe', 'application/octet-stream', 1024), { linkedType: 'declaration', linkedId: 'decl_1004', documentType: 'other' }, importer), 'disallowed file type rejected');
  await assert.throws(() => uploadAndAttach(mockFile('huge.pdf', 'application/pdf', appConfig.maxUploadBytes + 1), { linkedType: 'declaration', linkedId: 'decl_1004', documentType: 'invoice' }, importer), 'oversized file rejected');
  await assert.throws(() => uploadAndAttach(validFile, { linkedType: 'declaration', linkedId: 'decl_1005', documentType: 'invoice' }, importer), 'cannot attach to other-org declaration');
  await assert.throws(() => reviewDocument(doc.id, { status: 'accepted' }, importer), 'non-reviewer denied document review');

  const reviewed = await reviewDocument(doc.id, { status: 'accepted', reviewNote: 'Verified in smoke test' }, docOfficer);
  assert.equal(reviewed.status, 'accepted', 'document reviewer accepted file');
  assert.ok((await listDocuments(importer, { linkedId: 'decl_1004' })).some(d => d.id === doc.id), 'document listed for linked declaration');

  // LPCO workflow
  const payload = {
    declarationId: 'decl_1004', type: 'license', commodity: 'Integrated circuits',
    hsCode: '8542.3100', quantity: 100, unit: 'PCS', purpose: 'Commercial import'
  };
  await assert.throws(() => createLpcoApplication({ ...payload, hsCode: 'abc' }, importer), 'invalid HS code rejected');
  await assert.throws(() => createLpcoApplication({ ...payload, declarationId: 'decl_1005' }, importer), 'other-org declaration blocked for LPCO');
  const draft = await createLpcoApplication(payload, importer);
  assert.equal(draft.status, 'draft', 'LPCO starts as draft');
  assert.ok(/^LPCO-\d{4}-\d{6}$/.test(draft.applicationNumber), 'unique LPCO reference format');
  const submitted = await submitLpco(draft.id, importer);
  assert.equal(submitted.status, 'submitted', 'LPCO submitted');
  assert.ok(submitted.submittedAt, 'LPCO submission timestamp recorded');

  await assert.throws(() => reviewLpco(draft.id, { decision: 'rejected', rejectionReason: '' }, docOfficer), 'rejection requires reason');
  await assert.throws(() => reviewLpco(draft.id, { decision: 'approved' }, importer), 'applicant cannot approve own LPCO');
  const approved = await reviewLpco(draft.id, { decision: 'approved', rejectionReason: '' }, docOfficer);
  assert.equal(approved.status, 'approved', 'LPCO approved by reviewer');
  assert.equal(approved.decisionBy, docOfficer.id, 'decision maker recorded');
  assert.equal((await getLpco(draft.id, importer)).applicationNumber, submitted.applicationNumber, 'applicant can read own LPCO');
  await assert.throws(() => getLpco(draft.id, exporter), 'other-org LPCO read denied');
  assert.ok((await listLpco(importer, {})).every(x => x.organizationId === 'org_harbor'), 'LPCO list org-scoped');
}

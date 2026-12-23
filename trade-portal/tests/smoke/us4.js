import { DataService } from '../../js/services/db-service.js';
import { resolveTrackingReference, buildTrackingTimeline } from '../../js/modules/tracking.js';

export default async function run({ assert }) {
  const importer = await DataService.getById('users', 'u_importer');
  const exporter = await DataService.getById('users', 'u_exporter');
  const admin = await DataService.getById('users', 'u_admin');

  // Resolve by GD number and by challan number
  assert.equal((await resolveTrackingReference('GD-2026-001004', importer))?.id, 'decl_1004', 'track by GD number');
  assert.equal((await resolveTrackingReference('CH-2026-002004', importer))?.id, 'decl_1004', 'track by challan number');
  assert.equal((await resolveTrackingReference('PMT-2026-003003', importer))?.id, 'decl_1003', 'track by receipt reference');
  assert.equal(await resolveTrackingReference('GD-2026-001004', exporter), null, 'unauthorized reference resolves safely to null');
  assert.equal(await resolveTrackingReference('GD-9999-999999', importer), null, 'unknown reference resolves to null');
  await assert.throws(() => buildTrackingTimeline('decl_1004', exporter), 'other-org timeline denied');

  // Timeline reflects only recorded events
  const timeline = await buildTrackingTimeline('decl_1004', importer);
  const stage = name => timeline.stages.find(s => s.label === name);
  assert.equal(stage('Draft Created').state, 'done', 'draft creation recorded');
  assert.equal(stage('Declaration Submitted').state, 'done', 'submission recorded');
  assert.equal(stage('Challan Generated').state, 'done', 'challan stage recorded');
  assert.ok(stage('Payment Received').state !== 'done', 'payment not auto-marked for unpaid challan');
  assert.ok(stage('Approved').state !== 'done', 'approved not auto-marked');
  assert.ok(stage('Released').state !== 'done', 'released not auto-marked');

  const released = await buildTrackingTimeline('decl_1001', importer);
  const releasedStage = name => released.stages.find(s => s.label === name);
  assert.equal(releasedStage('Approved').state, 'done', 'approved recorded when audit action exists');
  assert.equal(releasedStage('Released').state, 'done', 'released recorded when status and audit action exist');

  // A submitted declaration with no approval action never gets Approved/Released
  const submitted = await buildTrackingTimeline('decl_1005', admin);
  assert.ok(submitted.stages.find(s => s.label === 'Approved').state !== 'done', 'submitted GD never auto-approved');
  assert.ok(submitted.stages.find(s => s.label === 'Released').state !== 'done', 'submitted GD never auto-released');
}

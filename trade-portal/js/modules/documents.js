import { DataService } from '../services/db-service.js';
import { StorageService } from '../services/storage-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { ENUMS } from '../config/app.config.js';
import { assertPermission, can, canAccessOrg, filterByOrg } from '../utils/permissions.js';
import { validateFile } from '../utils/validators.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { badge, date, label, money } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { documentReceiptHtml, printDocument } from '../utils/pdf.js';

const LINK_COLLECTIONS = { declaration: 'declarations', lpco: 'lpcoApplications', support: 'supportTickets' };

function assertOrg(actor, organizationId) {
  if (!canAccessOrg(actor, organizationId)) {
    throw Object.assign(new Error('Access denied: record belongs to another organization'), { code: 'PERMISSION_DENIED' });
  }
}

export async function uploadAndAttach(file, { linkedType = 'declaration', linkedId, documentType = 'other' }, actor) {
  assertPermission(actor, 'upload_document');
  const error = validateFile(file);
  if (error) throw Object.assign(new Error(error), { code: 'FILE_VALIDATION_FAILED' });
  const collection = LINK_COLLECTIONS[linkedType];
  if (!collection || !linkedId) throw Object.assign(new Error('Select a valid linked record'), { code: 'VALIDATION_FAILED' });
  const parent = await DataService.getById(collection, linkedId);
  if (!parent) throw Object.assign(new Error('Linked record not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, parent.organizationId);
  const record = await StorageService.uploadDocument(file, {
    organizationId: parent.organizationId,
    linkedType, linkedId, documentType
  });
  await Notifications.notifyOrg(parent.organizationId, {
    type: 'document_upload', title: 'Document uploaded',
    message: `${record.fileName} attached to ${linkedType} ${linkedId}.`,
    entityType: 'document', entityId: record.id
  });
  await AuditService.log({
    actor, action: 'DOCUMENT_UPLOADED', entityType: 'document', entityId: record.id,
    summary: `Uploaded ${record.fileName} (${documentType})`, organizationId: parent.organizationId,
    after: { status: 'uploaded', fileSize: record.fileSize }
  });
  return record;
}

export async function getDocument(id, actor) {
  const doc = await DataService.getById('documents', id);
  if (!doc) return null;
  assertOrg(actor, doc.organizationId);
  return doc;
}

export function filterDocuments(records, filters = {}) {
  let items = [...records];
  if (filters.status) items = items.filter(d => d.status === filters.status);
  if (filters.documentType) items = items.filter(d => d.documentType === filters.documentType);
  if (filters.linkedId) items = items.filter(d => d.linkedId === filters.linkedId);
  if (filters.linkedType) items = items.filter(d => d.linkedType === filters.linkedType);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(d => [d.fileName, d.documentType, d.linkedId].some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function listDocuments(actor, filters = {}) {
  const all = filterByOrg(await DataService.queryAll('documents', []), actor);
  return filterDocuments(all, filters).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
}

export async function reviewDocument(id, { status, reviewNote = '' }, actor) {
  assertPermission(actor, 'review_document');
  const doc = await DataService.getById('documents', id);
  if (!doc) throw Object.assign(new Error('Document not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, doc.organizationId);
  if (!ENUMS.DocumentStatus.includes(status) || ['uploaded', 'under_review'].includes(status)) {
    throw Object.assign(new Error('Decision must be accepted or rejected'), { code: 'VALIDATION_FAILED' });
  }
  const updated = await DataService.update('documents', id, { status, reviewNote }, { actorId: actor?.id });
  await Notifications.notifyOrg(doc.organizationId, {
    type: 'document_review', title: `Document ${status}`,
    message: `${doc.fileName} was ${status}.${reviewNote ? ` Note: ${reviewNote}` : ''}`,
    entityType: 'document', entityId: id
  });
  await AuditService.log({
    actor, action: 'DOCUMENT_REVIEWED', entityType: 'document', entityId: id,
    summary: `${status} ${doc.fileName}`, organizationId: doc.organizationId,
    before: { status: doc.status }, after: { status, reviewNote }
  });
  return updated;
}

export async function initDocumentsPage(user) {
  const [docs, declarations, lpcos] = await Promise.all([
    listDocuments(user, {}), DataService.queryAll('declarations', []), DataService.queryAll('lpcoApplications', [])
  ]);
  const ownDecls = filterByOrg(declarations, user);
  const ownLpcos = filterByOrg(lpcos, user);
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>Document Management</h1><p>Upload, review and print supporting trade documents</p></div>
    </div>
    <div class="alert alert-info">Allowed: PDF, JPG, PNG, DOCX · Maximum 10 MB. Demo mode stores metadata with a sample reference; live mode uploads to Firebase Storage.</div>
    <div class="grid grid-2">
      <div class="card"><div class="card-header"><h3>Upload Document</h3></div>
        <form id="doc-upload-form" novalidate>
          <div class="form-group"><label for="doc-linked-type">Attach To *</label>
            <select id="doc-linked-type" name="linkedType"><option value="declaration">Goods Declaration</option><option value="lpco">LPCO Application</option></select>
          </div>
          <div class="form-group"><label for="doc-linked-id">Linked Record *</label><select id="doc-linked-id" name="linkedId" required></select></div>
          <div class="form-group"><label for="doc-type">Document Type *</label>
            <select id="doc-type" name="documentType">${ENUMS.DocumentType.map(t => `<option value="${t}">${escapeHtml(label(t))}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label for="doc-file">File *</label><input id="doc-file" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png,.docx" required></div>
          <div id="doc-upload-alert"></div>
          <button class="btn btn-primary" type="submit" ${can(user, 'upload_document') ? '' : 'disabled'}>Upload &amp; Attach</button>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>Document Summary</h3></div>
        <dl class="detail-grid">
          <div class="detail-item"><dt>Total Documents</dt><dd>${docs.length}</dd></div>
          <div class="detail-item"><dt>Accepted</dt><dd>${docs.filter(d => d.status === 'accepted').length}</dd></div>
          <div class="detail-item"><dt>Pending Review</dt><dd>${docs.filter(d => ['uploaded', 'under_review'].includes(d.status)).length}</dd></div>
        </dl>
        <p class="text-muted mt-2" style="font-size:12px">Preview/download is restricted to your organization and authorized roles.</p>
      </div>
    </div>
    <div class="card mt-3">
      <div class="table-toolbar">
        <label class="sr-only" for="doc-q">Search documents</label>
        <input id="doc-q" type="search" placeholder="Search file name...">
        <label class="sr-only" for="doc-status">Status</label>
        <select id="doc-status"><option value="">All statuses</option>${ENUMS.DocumentStatus.map(s => `<option value="${s}">${escapeHtml(label(s))}</option>`).join('')}</select>
      </div>
      <div id="doc-table"></div>
    </div>`;

  function populateLinked() {
    const type = qs('#doc-linked-type').value;
    const list = type === 'declaration'
      ? ownDecls.map(d => [d.id, `${d.gdNumber} — ${d.companyName}`])
      : ownLpcos.map(l => [l.id, `${l.applicationNumber} — ${l.commodity}`]);
    qs('#doc-linked-id').innerHTML = list.map(([id, text]) => `<option value="${escapeHtml(id)}">${escapeHtml(text)}</option>`).join('');
  }
  qs('#doc-linked-type').addEventListener('change', populateLinked);
  populateLinked();

  qs('#doc-upload-form').addEventListener('submit', async e => {
    e.preventDefault();
    const file = qs('#doc-file').files?.[0];
    const alertBox = qs('#doc-upload-alert');
    alertBox.innerHTML = '';
    try {
      const created = await uploadAndAttach(file, {
        linkedType: qs('#doc-linked-type').value,
        linkedId: qs('#doc-linked-id').value,
        documentType: qs('#doc-type').value
      }, user);
      showToast(`Uploaded ${created.fileName}`, 'success');
      initDocumentsPage(user);
    } catch (err) {
      alertBox.innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
    }
  });

  const columns = [
    { key: 'fileName', label: 'File Name', render: d => `<strong>${escapeHtml(d.fileName)}</strong><br><span class="text-muted" style="font-size:11px">${Math.round((d.fileSize || 0) / 1024)} KB</span>` },
    { key: 'documentType', label: 'Type', render: d => escapeHtml(label(d.documentType)) },
    { key: 'linkedId', label: 'Linked To', render: d => `${escapeHtml(d.linkedType)}: ${escapeHtml(d.linkedId)}` },
    { key: 'status', label: 'Status', render: d => badge(d.status) },
    { key: 'createdAt', label: 'Uploaded', render: d => date(d.createdAt) },
    { key: 'actions', label: 'Actions', sortable: false, render: d => `
      <button type="button" class="btn btn-secondary btn-sm" data-receipt="${escapeHtml(d.id)}">Receipt</button>
      ${can(user, 'review_document') && ['uploaded', 'under_review'].includes(d.status) ? `<button type="button" class="btn btn-success btn-sm" data-review="accepted" data-id="${escapeHtml(d.id)}">Accept</button> <button type="button" class="btn btn-danger btn-sm" data-review="rejected" data-id="${escapeHtml(d.id)}">Reject</button>` : ''}` }
  ];
  let table = null;
  function refresh() {
    const filtered = filterDocuments(docs, { q: qs('#doc-q').value.trim(), status: qs('#doc-status').value });
    if (table) table.setRows(filtered);
    else table = renderTable({ container: '#doc-table', columns, rows: filtered, pageSize: 8, emptyMessage: 'No documents found' });
    host.querySelectorAll('[data-receipt]').forEach(btn => btn.addEventListener('click', () => {
      const doc = docs.find(d => d.id === btn.dataset.receipt);
      if (doc) printDocument(documentReceiptHtml(doc), `document-receipt-${doc.id}`);
    }));
    host.querySelectorAll('[data-review]').forEach(btn => btn.addEventListener('click', async () => {
      try {
        await reviewDocument(btn.dataset.id, { status: btn.dataset.review, reviewNote: 'Reviewed in demo workspace' }, user);
        showToast(`Document ${btn.dataset.review}`, 'success');
        initDocumentsPage(user);
      } catch (err) { showToast(err.message, 'error'); }
    }));
  }
  qs('#doc-q').addEventListener('input', refresh);
  qs('#doc-status').addEventListener('input', refresh);
  refresh();
}

import { DataService } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { APP_CONFIG, ENUMS, DECLARATION_TRANSITIONS } from '../config/app.config.js';
import { assertPermission, can, canAccessOrg, filterByOrg } from '../utils/permissions.js';
import { generateReference, uid } from '../utils/id.js';
import { validateDeclaration } from '../utils/validators.js';
import { escapeHtml, qs, pageParam } from '../utils/dom.js';
import { badge, date, dateTime, label, money, number } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { confirmDialog } from '../components/modal.js';
import { goodsDeclarationHtml, printDocument } from '../utils/pdf.js';

/** Value formula from data-model.md: customsValue = goods + freight + insurance + additional */
export function calculateTotals(items = [], charges = {}) {
  const totalGoodsValue = items.reduce((sum, item) => {
    const computed = Number(item.totalValue ?? (Number(item.quantity || 0) * Number(item.unitPrice || 0)));
    return sum + (Number.isFinite(computed) ? computed : 0);
  }, 0);
  const extras = ['freightCharges', 'insuranceCharges', 'additionalCharges']
    .reduce((sum, key) => sum + (Number(charges[key]) || 0), 0);
  return {
    totalGoodsValue: Math.round(totalGoodsValue * 100) / 100,
    customsValue: Math.round((totalGoodsValue + extras) * 100) / 100
  };
}

export async function generateGdNumber() {
  const existing = await DataService.queryAll('declarations', []);
  return generateReference('GD', existing.map(d => d.gdNumber));
}

function assertOrg(actor, record) {
  if (!canAccessOrg(actor, record.organizationId)) {
    const err = new Error('Access denied: record belongs to another organization');
    err.code = 'PERMISSION_DENIED';
    throw err;
  }
}

async function replaceItems(declarationId, organizationId, items, actor) {
  const existing = await DataService.queryAll('declarationItems', [{ field: 'declarationId', op: '==', value: declarationId }]);
  for (const old of existing) await DataService.delete('declarationItems', old.id);
  const created = [];
  for (const raw of items) {
    const quantity = Number(raw.quantity || 0);
    const unitPrice = Number(raw.unitPrice || 0);
    created.push(await DataService.create('declarationItems', {
      id: raw.id && raw.id.startsWith('item_') ? raw.id : uid('item'),
      declarationId,
      organizationId,
      hsCode: String(raw.hsCode || '').trim(),
      goodsDescription: String(raw.goodsDescription || '').trim(),
      quantity,
      unit: String(raw.unit || 'PCS').trim(),
      unitPrice,
      totalValue: Math.round(quantity * unitPrice * 100) / 100
    }, { actorId: actor?.id }));
  }
  return created;
}

export async function createDraft(payload, items = [], actor) {
  assertPermission(actor, 'create_declaration');
  const organizationId = can(actor, 'view_all_organizations') && payload.organizationId
    ? payload.organizationId : actor.organizationId;
  if (!organizationId) throw Object.assign(new Error('User is not associated with an organization'), { code: 'VALIDATION_FAILED' });
  const normalizedItems = items.map(i => ({
    ...i,
    totalValue: Math.round(Number(i.quantity || 0) * Number(i.unitPrice || 0) * 100) / 100
  }));
  const totals = calculateTotals(normalizedItems, payload);
  const existing = await DataService.queryAll('declarations', []);
  const used = new Set(existing.map(d => d.gdNumber));
  const gdNumber = (payload.gdNumber && !used.has(payload.gdNumber)) ? payload.gdNumber : generateReference('GD', [...used]);
  const record = await DataService.create('declarations', {
    ...payload,
    id: uid('decl'),
    gdNumber,
    status: 'draft',
    organizationId,
    currency: payload.currency || APP_CONFIG.currency,
    exchangeRate: payload.exchangeRate ?? 1,
    freightCharges: Number(payload.freightCharges || 0),
    insuranceCharges: Number(payload.insuranceCharges || 0),
    additionalCharges: Number(payload.additionalCharges || 0),
    totalGoodsValue: totals.totalGoodsValue,
    customsValue: totals.customsValue,
    submittedAt: null,
    approvedAt: null,
    rejectionReason: ''
  }, { actorId: actor?.id });
  await replaceItems(record.id, organizationId, normalizedItems, actor);
  await AuditService.log({
    actor, action: 'DECLARATION_DRAFT_CREATED', entityType: 'declaration', entityId: record.id,
    summary: `Created draft ${gdNumber}`, organizationId,
    after: { status: 'draft', customsValue: totals.customsValue }
  });
  return record;
}

export async function updateDraft(id, patch, actor) {
  assertPermission(actor, 'edit_draft_declaration');
  const decl = await DataService.getById('declarations', id);
  if (!decl) throw Object.assign(new Error('Declaration not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, decl);
  if (decl.status !== 'draft') {
    throw Object.assign(new Error('Only draft declarations can be edited'), { code: 'INVALID_STATE' });
  }
  const { items, ...fields } = patch;
  let currentItems = items
    ? await replaceItems(id, decl.organizationId, items, actor)
    : await DataService.queryAll('declarationItems', [{ field: 'declarationId', op: '==', value: id }]);
  const merged = { ...decl, ...fields };
  const totals = calculateTotals(currentItems, merged);
  const updated = await DataService.update('declarations', id, {
    ...fields, ...totals,
    freightCharges: Number(merged.freightCharges || 0),
    insuranceCharges: Number(merged.insuranceCharges || 0),
    additionalCharges: Number(merged.additionalCharges || 0),
    exchangeRate: merged.exchangeRate ?? 1
  }, { actorId: actor?.id });
  await AuditService.log({
    actor, action: 'DECLARATION_DRAFT_UPDATED', entityType: 'declaration', entityId: id,
    summary: `Updated draft ${decl.gdNumber}`, organizationId: decl.organizationId,
    before: { customsValue: decl.customsValue }, after: { customsValue: updated.customsValue }
  });
  return { ...updated, items: currentItems };
}

export async function submitDeclaration(id, actor) {
  assertPermission(actor, 'submit_declaration');
  const decl = await DataService.getById('declarations', id);
  if (!decl) throw Object.assign(new Error('Declaration not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, decl);
  if (decl.status !== 'draft') {
    throw Object.assign(new Error('Only draft declarations can be submitted'), { code: 'INVALID_STATE' });
  }
  const items = await DataService.queryAll('declarationItems', [{ field: 'declarationId', op: '==', value: id }]);
  const errors = validateDeclaration(decl, items);
  if (Object.keys(errors).length) {
    throw Object.assign(new Error('Complete all required declaration fields and valid line items before submitting'), {
      code: 'VALIDATION_FAILED', errors
    });
  }
  const updated = await DataService.update('declarations', id, {
    status: 'submitted', submittedAt: new Date().toISOString()
  }, { actorId: actor?.id });
  await Notifications.notifyOrg(decl.organizationId, {
    type: 'declaration_update', title: 'Goods Declaration submitted',
    message: `${decl.gdNumber} has been submitted for review.`,
    entityType: 'declaration', entityId: id
  });
  await AuditService.log({
    actor, action: 'DECLARATION_SUBMITTED', entityType: 'declaration', entityId: id,
    summary: `Submitted ${decl.gdNumber}`, organizationId: decl.organizationId,
    before: { status: 'draft' }, after: { status: 'submitted' }
  });
  return updated;
}

export async function transitionDeclarationStatus(id, nextStatus, actor, extra = {}, action = 'DECLARATION_STATUS_CHANGED') {
  const decl = await DataService.getById('declarations', id);
  if (!decl) throw Object.assign(new Error('Declaration not found'), { code: 'NOT_FOUND' });
  assertOrg(actor, decl);
  const allowed = DECLARATION_TRANSITIONS[decl.status] || [];
  if (!allowed.includes(nextStatus)) {
    throw Object.assign(new Error(`Invalid status transition: ${decl.status} → ${nextStatus}`), { code: 'INVALID_STATE' });
  }
  const updated = await DataService.update('declarations', id, { status: nextStatus, ...extra }, { actorId: actor?.id });
  await AuditService.log({
    actor, action, entityType: 'declaration', entityId: id,
    summary: `${decl.gdNumber} status changed to ${label(nextStatus)}`,
    organizationId: decl.organizationId,
    before: { status: decl.status }, after: { status: nextStatus }
  });
  return updated;
}

export async function getDeclaration(id, actor) {
  const decl = await DataService.getById('declarations', id);
  if (!decl) return null;
  assertOrg(actor, decl);
  const items = await DataService.queryAll('declarationItems', [{ field: 'declarationId', op: '==', value: id }]);
  return { ...decl, items };
}

export function filterDeclarations(records, filters = {}) {
  let items = [...records];
  if (filters.status) items = items.filter(d => d.status === filters.status);
  if (filters.declarationType) items = items.filter(d => d.declarationType === filters.declarationType);
  if (filters.fromDate) items = items.filter(d => (d.createdAt || '').slice(0, 10) >= filters.fromDate);
  if (filters.toDate) items = items.filter(d => (d.createdAt || '').slice(0, 10) <= filters.toDate);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(d => [d.gdNumber, d.companyName, d.importerExporterName, d.blAwbNumber, d.countryOfOrigin]
      .some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function listDeclarations(actor, filters = {}) {
  const all = filterByOrg(await DataService.queryAll('declarations', []), actor);
  return filterDeclarations(all, filters).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
}

/* ----------------------------- UI Pages ----------------------------- */

export async function initDeclarationsPage(user) {
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>Goods Declarations</h1><p>Create, submit, search and manage import/export declarations</p></div>
      <div class="page-actions">
        ${can(user, 'create_declaration') ? '<a class="btn btn-primary" href="declaration-new.html">+ New Declaration</a>' : ''}
        <button class="btn btn-secondary" type="button" id="gd-export-csv">Export CSV</button>
      </div>
    </div>
    <div class="card">
      <div class="table-toolbar">
        <label class="sr-only" for="gd-q">Search declarations</label>
        <input id="gd-q" type="search" placeholder="Search GD no, company, B/L...">
        <label class="sr-only" for="gd-status">Status</label>
        <select id="gd-status"><option value="">All statuses</option>${ENUMS.DeclarationStatus.map(s => `<option value="${s}">${escapeHtml(label(s))}</option>`).join('')}</select>
        <label class="sr-only" for="gd-type">Type</label>
        <select id="gd-type"><option value="">All types</option><option value="import">Import</option><option value="export">Export</option></select>
      </div>
      <div id="gd-table"></div>
    </div>`;

  const rows = await listDeclarations(user, {});
  let table = null;
  const columns = [
    { key: 'gdNumber', label: 'GD Number', render: r => `<a href="declaration-detail.html?id=${encodeURIComponent(r.id)}"><strong>${escapeHtml(r.gdNumber)}</strong></a>` },
    { key: 'declarationType', label: 'Type', render: r => escapeHtml(label(r.declarationType)) },
    { key: 'companyName', label: 'Company / Trader' },
    { key: 'status', label: 'Status', render: r => badge(r.status) },
    { key: 'customsValue', label: 'Customs Value', class: 'text-right', render: r => money(r.customsValue, r.currency) },
    { key: 'createdAt', label: 'Created', render: r => date(r.createdAt) },
    { key: 'actions', label: 'Actions', sortable: false, render: r => `<a class="btn btn-secondary btn-sm" href="declaration-detail.html?id=${encodeURIComponent(r.id)}">View</a>${r.status === 'draft' && can(user, 'edit_draft_declaration') ? ` <a class="btn btn-primary btn-sm" href="declaration-new.html?id=${encodeURIComponent(r.id)}">Edit</a>` : ''}` }
  ];
  function refresh() {
    const filtered = filterDeclarations(rows, {
      q: qs('#gd-q').value.trim(), status: qs('#gd-status').value, declarationType: qs('#gd-type').value
    });
    if (table) table.setRows(filtered);
    else table = renderTable({ container: '#gd-table', columns, rows: filtered, pageSize: 8, emptyMessage: 'No declarations match your filters' });
    qs('#gd-export-csv').onclick = () => exportDeclarationsCsv(filtered);
  }
  ['#gd-q', '#gd-status', '#gd-type'].forEach(s => qs(s).addEventListener('input', refresh));
  refresh();
}

function exportDeclarationsCsv(rows) {
  import('../utils/csv.js').then(({ downloadCsv }) => {
    downloadCsv(`tradeport-declarations-${date(new Date()).replace(/\s+/g, '-')}`, rows.map(r => ({
      gdNumber: r.gdNumber, type: r.declarationType, status: label(r.status), company: r.companyName,
      ntn: r.ntn, customsValue: r.customsValue, currency: r.currency, createdAt: r.createdAt
    })), ['gdNumber', 'type', 'status', 'company', 'ntn', 'customsValue', 'currency', 'createdAt']);
  });
}

const GD_FIELDS = [
  'declarationType', 'importerExporterName', 'ntn', 'cnic', 'companyName', 'address',
  'countryOfOrigin', 'countryOfDestination', 'portOfLoading', 'portOfDischarge',
  'shipmentDate', 'blAwbNumber', 'currency', 'exchangeRate', 'freightCharges',
  'insuranceCharges', 'additionalCharges', 'additionalInformation'
];

export async function initDeclarationFormPage(user) {
  const host = qs('#page-body');
  const id = pageParam('id');
  let existing = null, items = [];
  if (id) {
    existing = await getDeclaration(id, user);
    if (!existing) { showToast('Declaration not found', 'error'); location.href = 'declarations.html'; return; }
    if (existing.status !== 'draft') { showToast('Only draft declarations can be edited', 'error'); location.href = `declaration-detail.html?id=${id}`; return; }
    items = existing.items.map(i => ({ ...i }));
  }
  const org = user.organizationId ? await DataService.getById('organizations', user.organizationId) : null;
  const v = (key, fallback = '') => escapeHtml(existing?.[key] ?? fallback);
  host.innerHTML = `
    <div class="page-header">
      <div><h1>${existing ? 'Edit Draft Declaration' : 'New Goods Declaration'}</h1><p>${existing ? escapeHtml(existing.gdNumber) : 'Complete declaration details and goods line items; totals calculate automatically'}</p></div>
      <div class="page-actions"><a class="btn btn-secondary" href="declarations.html">Back to list</a></div>
    </div>
    <form id="gd-form" novalidate>
      <div class="card">
        <div class="card-header"><h3>Declaration &amp; Trader Details</h3></div>
        <div class="form-row">
          <div class="form-group"><label for="declarationType">Declaration Type *</label>
            <select id="declarationType" name="declarationType"><option value="import" ${v('declarationType') === 'import' || !existing ? 'selected' : ''}>Import</option><option value="export" ${v('declarationType') === 'export' ? 'selected' : ''}>Export</option></select>
          </div>
          <div class="form-group"><label for="currency">Currency *</label><input id="currency" name="currency" value="${v('currency', 'PKR')}" required></div>
        </div>
        <div class="form-row">
          <div class="form-group" id="grp-importerExporterName"><label for="importerExporterName">Importer / Exporter Name *</label><input id="importerExporterName" name="importerExporterName" value="${v('importerExporterName', user.displayName)}" required><div class="field-error"></div></div>
          <div class="form-group" id="grp-companyName"><label for="companyName">Company Name *</label><input id="companyName" name="companyName" value="${v('companyName', org?.name || '')}" required><div class="field-error"></div></div>
        </div>
        <div class="form-row">
          <div class="form-group" id="grp-ntn"><label for="ntn">NTN *</label><input id="ntn" name="ntn" value="${v('ntn', org?.ntn || '')}" placeholder="1234567-8" required><div class="field-error"></div></div>
          <div class="form-group" id="grp-cnic"><label for="cnic">CNIC *</label><input id="cnic" name="cnic" value="${v('cnic', user.cnic || '')}" placeholder="35201-1234567-1" required><div class="field-error"></div></div>
        </div>
        <div class="form-group" id="grp-address"><label for="address">Address *</label><input id="address" name="address" value="${v('address', org?.address || '')}" required><div class="field-error"></div></div>
        <div class="form-row">
          <div class="form-group" id="grp-countryOfOrigin"><label for="countryOfOrigin">Country of Origin *</label><input id="countryOfOrigin" name="countryOfOrigin" value="${v('countryOfOrigin', 'CN')}" placeholder="ISO code e.g. CN" required><div class="field-error"></div></div>
          <div class="form-group" id="grp-countryOfDestination"><label for="countryOfDestination">Country of Destination *</label><input id="countryOfDestination" name="countryOfDestination" value="${v('countryOfDestination', 'PK')}" placeholder="ISO code e.g. PK" required><div class="field-error"></div></div>
        </div>
        <div class="form-row">
          <div class="form-group" id="grp-portOfLoading"><label for="portOfLoading">Port of Loading *</label><input id="portOfLoading" name="portOfLoading" value="${v('portOfLoading')}" required><div class="field-error"></div></div>
          <div class="form-group" id="grp-portOfDischarge"><label for="portOfDischarge">Port of Discharge *</label><input id="portOfDischarge" name="portOfDischarge" value="${v('portOfDischarge')}" required><div class="field-error"></div></div>
        </div>
        <div class="form-row-3">
          <div class="form-group"><label for="shipmentDate">Shipment Date</label><input id="shipmentDate" name="shipmentDate" type="date" value="${v('shipmentDate')}"></div>
          <div class="form-group"><label for="blAwbNumber">B/L or AWB Number</label><input id="blAwbNumber" name="blAwbNumber" value="${v('blAwbNumber')}"></div>
          <div class="form-group"><label for="exchangeRate">Exchange Rate</label><input id="exchangeRate" name="exchangeRate" type="number" step="0.0001" value="${v('exchangeRate', '1')}"></div>
        </div>
      </div>
      <div class="card mt-3">
        <div class="card-header"><h3>Goods Line Items</h3><button class="btn btn-secondary btn-sm" type="button" id="add-item">+ Add Line</button></div>
        <div id="item-errors"></div>
        <div class="table-wrap"><table class="data-table"><thead><tr>
          <th>HS Code *</th><th>Goods Description *</th><th>Quantity *</th><th>Unit *</th><th>Unit Price *</th><th>Line Total</th><th></th>
        </tr></thead><tbody id="item-rows"></tbody>
        <tfoot><tr><td colspan="5" class="text-right">Total Goods Value</td><td id="goods-total">PKR 0</td><td></td></tr></tfoot></table></div>
      </div>
      <div class="card mt-3">
        <div class="card-header"><h3>Charges &amp; Customs Value</h3></div>
        <div class="form-row-3">
          <div class="form-group"><label for="freightCharges">Freight Charges</label><input id="freightCharges" name="freightCharges" type="number" min="0" step="0.01" value="${v('freightCharges', '0')}"></div>
          <div class="form-group"><label for="insuranceCharges">Insurance Charges</label><input id="insuranceCharges" name="insuranceCharges" type="number" min="0" step="0.01" value="${v('insuranceCharges', '0')}"></div>
          <div class="form-group"><label for="additionalCharges">Additional Charges</label><input id="additionalCharges" name="additionalCharges" type="number" min="0" step="0.01" value="${v('additionalCharges', '0')}"></div>
        </div>
        <div class="form-group"><label for="additionalInformation">Additional Information</label><textarea id="additionalInformation" name="additionalInformation" rows="3">${v('additionalInformation')}</textarea></div>
        <div class="alert alert-info">Calculated Customs Value: <strong id="customs-total">PKR 0</strong></div>
        <div id="gd-form-alert"></div>
        <div class="page-actions">
          <button class="btn btn-secondary" type="submit" data-action="draft">${existing ? 'Save Draft' : 'Save as Draft'}</button>
          ${can(user, 'submit_declaration') ? '<button class="btn btn-primary" type="submit" data-action="submit">Save &amp; Submit</button>' : ''}
        </div>
      </div>
    </form>`;

  let lineItems = items.length ? items.map(i => ({ ...i })) : [emptyItem()];
  function emptyItem() { return { hsCode: '', goodsDescription: '', quantity: 1, unit: 'PCS', unitPrice: 0, totalValue: 0 }; }
  function readItems() {
    return Array.from(qs('#item-rows').querySelectorAll('tr')).map(tr => ({
      hsCode: tr.querySelector('[data-f="hsCode"]').value.trim(),
      goodsDescription: tr.querySelector('[data-f="goodsDescription"]').value.trim(),
      quantity: Number(tr.querySelector('[data-f="quantity"]').value),
      unit: tr.querySelector('[data-f="unit"]').value.trim(),
      unitPrice: Number(tr.querySelector('[data-f="unitPrice"]').value)
    }));
  }
  function recompute() {
    const data = readItems();
    const totals = calculateTotals(data, {
      freightCharges: qs('#freightCharges').value,
      insuranceCharges: qs('#insuranceCharges').value,
      additionalCharges: qs('#additionalCharges').value
    });
    qs('#goods-total').textContent = money(totals.totalGoodsValue, qs('#currency').value);
    qs('#customs-total').textContent = money(totals.customsValue, qs('#currency').value);
    Array.from(qs('#item-rows').querySelectorAll('tr')).forEach((tr, idx) => {
      tr.querySelector('.line-total').textContent = money((Number(data[idx].quantity) || 0) * (Number(data[idx].unitPrice) || 0), qs('#currency').value);
    });
  }
  function renderItems() {
    qs('#item-rows').innerHTML = lineItems.map((item, i) => `<tr>
      <td><input data-f="hsCode" value="${escapeHtml(item.hsCode)}" placeholder="8471.3000" aria-label="HS Code ${i + 1}"></td>
      <td><input data-f="goodsDescription" value="${escapeHtml(item.goodsDescription)}" placeholder="Description" aria-label="Goods description ${i + 1}"></td>
      <td><input data-f="quantity" type="number" min="0.01" step="any" value="${escapeHtml(item.quantity)}" aria-label="Quantity ${i + 1}" style="width:90px"></td>
      <td><input data-f="unit" value="${escapeHtml(item.unit)}" aria-label="Unit ${i + 1}" style="width:75px"></td>
      <td><input data-f="unitPrice" type="number" min="0" step="any" value="${escapeHtml(item.unitPrice)}" aria-label="Unit price ${i + 1}" style="width:120px"></td>
      <td class="line-total text-right"></td>
      <td><button type="button" class="btn btn-danger btn-sm" data-remove="${i}" aria-label="Remove line ${i + 1}">&times;</button></td>
    </tr>`).join('');
    qs('#item-rows').querySelectorAll('input').forEach(inp => inp.addEventListener('input', recompute));
    qs('#item-rows').querySelectorAll('[data-remove]').forEach(btn => btn.addEventListener('click', () => {
      lineItems = readItems();
      lineItems.splice(Number(btn.dataset.remove), 1);
      if (!lineItems.length) lineItems.push(emptyItem());
      renderItems();
    }));
    recompute();
  }
  qs('#add-item').addEventListener('click', () => { lineItems = readItems(); lineItems.push(emptyItem()); renderItems(); });
  ['#freightCharges', '#insuranceCharges', '#additionalCharges', '#currency'].forEach(s => qs(s).addEventListener('input', recompute));
  renderItems();

  function showErrors(errors) {
    host.querySelectorAll('[id^="grp-"]').forEach(g => {
      g.classList.remove('has-error');
      const err = g.querySelector('.field-error');
      if (err) err.textContent = '';
    });
    for (const [key, msg] of Object.entries(errors)) {
      if (key.startsWith('item[')) continue;
      const group = qs(`#grp-${key}`);
      if (group) { group.classList.add('has-error'); group.querySelector('.field-error').textContent = msg; }
    }
    const itemErrors = Object.entries(errors).filter(([k]) => k.startsWith('item['));
    qs('#item-errors').innerHTML = itemErrors.length
      ? `<div class="alert alert-danger">${itemErrors.map(([k, m]) => escapeHtml(`${k}: ${m}`)).join('<br>')}</div>` : '';
  }

  qs('#gd-form').addEventListener('submit', async e => {
    e.preventDefault();
    const submit = e.submitter?.dataset.action === 'submit';
    const data = Object.fromEntries(new FormData(e.target).entries());
    const items = readItems();
    const errors = validateDeclaration(data, items);
    if (submit && Object.keys(errors).length) { showErrors(errors); qs('#gd-form-alert').innerHTML = '<div class="alert alert-danger">Fix the highlighted fields before submitting.</div>'; return; }
    if (!submit && (errors.declarationType || errors.ntn || errors.cnic)) { showErrors(errors); return; }
    showErrors({});
    qs('#gd-form-alert').innerHTML = '';
    const btn = e.submitter; btn.disabled = true;
    try {
      const payload = { ...data, ...calculateTotals(items, data) };
      let saved;
      if (existing) saved = await updateDraft(existing.id, { ...payload, items }, user);
      else saved = await createDraft(payload, items, user);
      if (submit) {
        await submitDeclaration(saved.id, user);
        showToast(`Submitted ${saved.gdNumber}`, 'success');
      } else {
        showToast(`Saved draft ${saved.gdNumber}`, 'success');
      }
      location.href = `declaration-detail.html?id=${encodeURIComponent(saved.id)}`;
    } catch (err) {
      if (err.errors) showErrors(err.errors);
      qs('#gd-form-alert').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`;
      btn.disabled = false;
    }
  });
}

export async function initDeclarationDetailPage(user) {
  const id = pageParam('id');
  const decl = await getDeclaration(id, user);
  if (!decl) { qs('#page-body').innerHTML = '<div class="empty-state"><strong>Declaration not found</strong><span>Check the reference or your organization access.</span></div>'; return; }
  const org = decl.organizationId ? await DataService.getById('organizations', decl.organizationId) : null;
  const [docs, challans, assessments] = await Promise.all([
    DataService.queryAll('documents', [{ field: 'linkedId', op: '==', value: id }]),
    DataService.queryAll('challans', [{ field: 'declarationId', op: '==', value: id }]),
    DataService.queryAll('assessments', [{ field: 'declarationId', op: '==', value: id }])
  ]);
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header">
      <div><h1>${escapeHtml(decl.gdNumber)}</h1><p>${escapeHtml(label(decl.declarationType))} Declaration · ${badge(decl.status)}</p></div>
      <div class="page-actions">
        <a class="btn btn-secondary" href="declarations.html">Back</a>
        ${decl.status === 'draft' && can(user, 'edit_draft_declaration') ? `<a class="btn btn-primary" href="declaration-new.html?id=${encodeURIComponent(id)}">Edit Draft</a>` : ''}
        ${decl.status === 'draft' && can(user, 'submit_declaration') ? '<button class="btn btn-success" type="button" id="detail-submit">Submit Declaration</button>' : ''}
        ${decl.status === 'submitted' && can(user, 'generate_challan') ? `<a class="btn btn-primary" href="challans.html?generateFor=${encodeURIComponent(id)}">Generate Challan</a>` : ''}
        <button class="btn btn-secondary" type="button" id="print-gd">Print / Save PDF</button>
      </div>
    </div>
    <div class="alert alert-warning">Simulated demonstration record — not an official customs filing.</div>
    ${decl.rejectionReason ? `<div class="alert alert-danger"><strong>Rejection reason:</strong> ${escapeHtml(decl.rejectionReason)}</div>` : ''}
    <div class="card">
      <div class="card-header"><h3>Declaration Details</h3><span class="text-muted">Created ${dateTime(decl.createdAt)}</span></div>
      <dl class="detail-grid">
        ${[['Importer / Exporter', decl.importerExporterName], ['Company', decl.companyName], ['NTN', decl.ntn], ['CNIC', decl.cnic],
          ['Address', decl.address], ['Organization', org?.name], ['Country of Origin', decl.countryOfOrigin],
          ['Country of Destination', decl.countryOfDestination], ['Port of Loading', decl.portOfLoading],
          ['Port of Discharge', decl.portOfDischarge], ['Shipment Date', date(decl.shipmentDate)], ['B/L or AWB', decl.blAwbNumber],
          ['Currency', decl.currency], ['Exchange Rate', decl.exchangeRate], ['Submitted At', dateTime(decl.submittedAt)],
          ['Approved At', dateTime(decl.approvedAt)]].map(([k, val]) => `<div class="detail-item"><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(val || '—')}</dd></div>`).join('')}
      </dl>
      ${decl.additionalInformation ? `<p class="mt-2"><strong>Additional Information:</strong> ${escapeHtml(decl.additionalInformation)}</p>` : ''}
    </div>
    <div class="card mt-3">
      <div class="card-header"><h3>Goods Line Items</h3></div>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>HS Code</th><th>Description</th><th class="text-right">Quantity</th><th class="text-right">Unit Price</th><th class="text-right">Line Total</th></tr></thead><tbody>
        ${decl.items.length ? decl.items.map(i => `<tr><td>${escapeHtml(i.hsCode)}</td><td>${escapeHtml(i.goodsDescription)}</td><td class="text-right">${number(i.quantity)} ${escapeHtml(i.unit)}</td><td class="text-right">${money(i.unitPrice, decl.currency)}</td><td class="text-right">${money(i.totalValue, decl.currency)}</td></tr>`).join('') : '<tr><td colspan="5">No line items</td></tr>'}
      </tbody><tfoot><tr><td colspan="4" class="text-right">Total Goods Value</td><td class="text-right">${money(decl.totalGoodsValue, decl.currency)}</td></tr></tfoot></table></div>
      <table class="data-table mt-2" style="max-width:380px;margin-left:auto"><tbody>
        <tr><td>Freight Charges</td><td class="text-right">${money(decl.freightCharges, decl.currency)}</td></tr>
        <tr><td>Insurance Charges</td><td class="text-right">${money(decl.insuranceCharges, decl.currency)}</td></tr>
        <tr><td>Additional Charges</td><td class="text-right">${money(decl.additionalCharges, decl.currency)}</td></tr>
        <tr><th>Customs Value</th><th class="text-right">${money(decl.customsValue, decl.currency)}</th></tr>
      </tbody></table>
    </div>
    <div class="grid grid-2 mt-3">
      <div class="card"><div class="card-header"><h3>Linked Documents (${docs.filter(d => d.linkedType === 'declaration').length})</h3><a href="documents.html">Manage</a></div>
        ${docs.length ? `<ul class="timeline">${docs.map(d => `<li class="done"><strong>${escapeHtml(d.fileName)}</strong><span>${escapeHtml(label(d.documentType))} · ${badge(d.status)} · ${date(d.createdAt)}</span></li>`).join('')}</ul>` : '<div class="empty-state">No documents attached</div>'}
      </div>
      <div class="card"><div class="card-header"><h3>Challans &amp; Assessment</h3></div>
        ${challans.length ? challans.map(c => `<p><a href="challan-detail.html?id=${encodeURIComponent(c.id)}"><strong>${escapeHtml(c.challanNumber)}</strong></a> · ${money(c.totalPayable)} · ${badge(c.status)}</p>`).join('') : '<p class="text-muted">No challan generated yet</p>'}
        ${assessments.length ? assessments.map(a => `<div class="alert alert-info"><strong>Assessment ${escapeHtml(label(a.status))}</strong><br>${escapeHtml(a.notes || 'No notes')}${a.requestedDocuments?.length ? `<br>Requested: ${escapeHtml(a.requestedDocuments.join(', '))}` : ''}</div>`).join('') : ''}
      </div>
    </div>`;

  qs('#print-gd').addEventListener('click', () => printDocument(goodsDeclarationHtml(decl, decl.items, org), decl.gdNumber));
  qs('#detail-submit')?.addEventListener('click', async () => {
    if (!await confirmDialog({ title: 'Submit Declaration', message: `Submit ${decl.gdNumber}? You will not be able to edit it afterwards.`, confirmText: 'Submit' })) return;
    try {
      await submitDeclaration(id, user);
      showToast('Declaration submitted', 'success');
      initDeclarationDetailPage(user);
    } catch (err) { showToast(err.message, 'error'); }
  });
}

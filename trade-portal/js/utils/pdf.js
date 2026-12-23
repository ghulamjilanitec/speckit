import { APP_CONFIG } from '../config/app.config.js';
import { date, dateTime, money, label } from './formatters.js';
import { escapeHtml } from './dom.js';

function shell(title, body) {
  return `<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><title>${escapeHtml(title)}</title>
<style>
  body{font-family:'Segoe UI',Arial,sans-serif;color:#162437;margin:0;padding:28px;font-size:13px}
  .doc{max-width:900px;margin:auto}.head{display:flex;justify-content:space-between;border-bottom:2px solid #0b1c36;padding-bottom:14px;margin-bottom:18px}
  .brand{font-size:20px;font-weight:700;color:#0b1c36}.tag{font-size:11px;color:#68788d}
  h1{font-size:19px;margin:0 0 8px}h2{font-size:14px;margin:18px 0 8px}
  table{width:100%;border-collapse:collapse;margin:10px 0}th,td{border:1px solid #dce3ec;padding:8px;text-align:left}
  th{background:#f5f7fa}.right{text-align:right}.demo{color:#b45309;font-weight:700;text-align:center;font-size:11px;margin-bottom:14px}
  .sig{display:flex;justify-content:space-between;margin-top:52px}.line{border-top:1px solid #162437;padding-top:6px;min-width:210px;color:#68788d;font-size:11px}
  .meta{display:grid;grid-template-columns:repeat(3,1fr);gap:10px 18px}.meta div span{display:block;font-size:10px;color:#68788d;text-transform:uppercase}
  .meta div strong{font-size:13px}.totals{width:320px;margin-left:auto}
</style></head><body><div class="doc">
<div class="demo">SIMULATED DEMONSTRATION DOCUMENT — ${escapeHtml(APP_CONFIG.name)} IS NOT A GOVERNMENT AUTHORITY</div>
<div class="head"><div><div class="brand">${escapeHtml(APP_CONFIG.name)}</div><div class="tag">${escapeHtml(APP_CONFIG.tagline)} · Independent Demo System</div></div>
<div class="tag">${escapeHtml(title)}<br>Generated: ${dateTime(new Date())}</div></div>
${body}
<div class="sig"><div class="line">Applicant / Authorized Representative Signature</div><div class="line">Authorized Officer Signature (Demo Placeholder)</div></div>
</div></body></html>`;
}

function metaBlock(pairs) {
  return `<div class="meta">${pairs.map(([k, v]) => `<div><span>${escapeHtml(k)}</span><strong>${escapeHtml(v ?? '—')}</strong></div>`).join('')}</div>`;
}

export function goodsDeclarationHtml(decl, items = [], organization = null) {
  const rows = items.map(i => `<tr><td>${escapeHtml(i.hsCode)}</td><td>${escapeHtml(i.goodsDescription)}</td><td class="right">${i.quantity} ${escapeHtml(i.unit)}</td><td class="right">${money(i.unitPrice, decl.currency)}</td><td class="right">${money(i.totalValue, decl.currency)}</td></tr>`).join('');
  return shell('Goods Declaration', `
<h1>Goods Declaration (${escapeHtml(decl.declarationType || '').toUpperCase()})</h1>
<p>Reference: <strong>${escapeHtml(decl.gdNumber)}</strong> · Status: <strong>${escapeHtml(label(decl.status))}</strong></p>
<h2>Trader &amp; Shipment Details</h2>
${metaBlock([
  ['Importer / Exporter', decl.importerExporterName], ['Company', decl.companyName], ['NTN', decl.ntn], ['CNIC', decl.cnic],
  ['Address', decl.address], ['Country of Origin', decl.countryOfOrigin], ['Country of Destination', decl.countryOfDestination],
  ['Port of Loading', decl.portOfLoading], ['Port of Discharge', decl.portOfDischarge], ['B/L or AWB', decl.blAwbNumber],
  ['Shipment Date', date(decl.shipmentDate)], ['Currency', decl.currency]
])}
<h2>Goods Line Items</h2>
<table><thead><tr><th>HS Code</th><th>Description</th><th class="right">Quantity</th><th class="right">Unit Price</th><th class="right">Total</th></tr></thead>
<tbody>${rows || '<tr><td colspan="5">No line items</td></tr>'}</tbody></table>
<h2>Value Summary</h2>
<table class="totals"><tbody>
<tr><td>Total Goods Value</td><td class="right">${money(decl.totalGoodsValue, decl.currency)}</td></tr>
<tr><td>Freight Charges</td><td class="right">${money(decl.freightCharges, decl.currency)}</td></tr>
<tr><td>Insurance</td><td class="right">${money(decl.insuranceCharges, decl.currency)}</td></tr>
<tr><td>Additional Charges</td><td class="right">${money(decl.additionalCharges, decl.currency)}</td></tr>
<tr><th>Customs Value</th><th class="right">${money(decl.customsValue, decl.currency)}</th></tr>
</tbody></table>
${decl.additionalInformation ? `<h2>Additional Information</h2><p>${escapeHtml(decl.additionalInformation)}</p>` : ''}
<p class="tag">Organization: ${escapeHtml(organization?.name || decl.companyName || '—')}</p>`);
}

export function challanHtml(challan) {
  return shell('Customs Challan', `
<h1>Payment Challan</h1>
<p>Challan No: <strong>${escapeHtml(challan.challanNumber)}</strong> · GD Reference: <strong>${escapeHtml(challan.gdNumber)}</strong> · Status: <strong>${escapeHtml(label(challan.status))}</strong></p>
${metaBlock([['Importer / Company', challan.importerName], ['NTN', challan.ntn], ['Issue Date', date(challan.issueDate)], ['Due Date', date(challan.dueDate)]])}
<h2>Charge Breakdown (Simulated Assessment)</h2>
<table><tbody>
<tr><td>Customs Duty</td><td class="right">${money(challan.dutyAmount)}</td></tr>
<tr><td>Sales Tax</td><td class="right">${money(challan.salesTax)}</td></tr>
<tr><td>Additional Customs Duty</td><td class="right">${money(challan.additionalCustomsDuty)}</td></tr>
<tr><td>Regulatory Duty</td><td class="right">${money(challan.regulatoryDuty)}</td></tr>
<tr><td>Other Charges</td><td class="right">${money(challan.otherCharges)}</td></tr>
<tr><th>Total Payable</th><th class="right">${money(challan.totalPayable)}</th></tr>
</tbody></table>
<p class="tag">This challan is generated by an independent demonstration system. No bank payment is processed.</p>`);
}

export function receiptHtml(payment, challan) {
  return shell('Simulated Payment Receipt', `
<h1>Simulated Payment Receipt</h1>
<p class="tag">DEMO ONLY — No real funds were transferred and no bank integration is active.</p>
${metaBlock([['Receipt Reference', payment.referenceNumber], ['Challan No', challan?.challanNumber], ['GD Reference', challan?.gdNumber],
  ['Amount', money(payment.amount)], ['Method', payment.method], ['Status', label(payment.status)], ['Paid At', dateTime(payment.paidAt)]])}
<p>Payment recorded in demonstration mode (isSimulated: true).</p>`);
}

export function tradeSummaryHtml(title, rows, totals) {
  return shell(title, `<h1>${escapeHtml(title)}</h1>
<table><thead><tr><th>Reference</th><th>Type</th><th>Status</th><th class="right">Value</th><th>Date</th></tr></thead>
<tbody>${rows.map(r => `<tr><td>${escapeHtml(r.gdNumber || r.challanNumber || r.applicationNumber || r.id)}</td><td>${escapeHtml(label(r.declarationType || r.type || r.status))}</td><td>${escapeHtml(label(r.status))}</td><td class="right">${money(r.totalGoodsValue ?? r.totalPayable ?? 0, r.currency)}</td><td>${date(r.createdAt)}</td></tr>`).join('') || '<tr><td colspan="5">No records</td></tr>'}</tbody></table>
${totals ? `<p><strong>Total records:</strong> ${totals.count} · <strong>Total value:</strong> ${money(totals.value)}</p>` : ''}`);
}

export function licenseApplicationHtml(app) {
  return shell('License Application', `<h1>License / Permit / Certificate Application</h1>
${metaBlock([['Application No', app.applicationNumber], ['Type', label(app.type)], ['Commodity', app.commodity], ['HS Code', app.hsCode],
  ['Quantity', `${app.quantity ?? '—'} ${app.unit ?? ''}`], ['Purpose', app.purpose], ['Status', label(app.status)],
  ['Submitted', date(app.submittedAt)], ['Decision', label(app.status)], ['Rejection Reason', app.rejectionReason || '—']])}`);
}

export function documentReceiptHtml(doc) {
  return shell('Document Submission Receipt', `<h1>Document Submission Receipt</h1>
${metaBlock([['Document ID', doc.id], ['Type', label(doc.documentType)], ['File Name', doc.fileName],
  ['Size', `${Math.round((doc.fileSize || 0) / 1024)} KB`], ['Linked To', `${doc.linkedType}: ${doc.linkedId}`],
  ['Status', label(doc.status)], ['Submitted', date(doc.createdAt)], ['Review Note', doc.reviewNote || '—']])}`);
}

export function printDocument(html, filename) {
  if (typeof window === 'undefined') return;
  const win = window.open('', '_blank', 'width=960,height=800');
  if (!win) return;
  win.document.open(); win.document.write(html); win.document.close();
  win.focus();
  setTimeout(() => { try { win.print(); } catch (_) { /* user can print manually */ } }, 300);
  if (filename) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = `${filename}.html`;
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

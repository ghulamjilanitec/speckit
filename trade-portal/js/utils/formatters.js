import { STATUS_LABELS } from '../config/app.config.js';

export function money(value, currency = 'PKR') {
  const num = Number(value || 0);
  const formatted = num.toLocaleString('en-PK', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  return currency === 'PKR' ? `PKR ${formatted}` : `${currency} ${formatted}`;
}
export function number(value) { return Number(value || 0).toLocaleString('en-PK'); }
export function date(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}
export function dateTime(value) {
  if (!value) return '—';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}
export function label(status) { return STATUS_LABELS[status] || String(status || '').replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()); }
export function badge(status, text) {
  const key = String(status || '').replace(/[^a-z_]/gi, '').toLowerCase();
  return `<span class="badge badge-${key}">${escapeHtmlSafe(text || label(status))}</span>`;
}
function escapeHtmlSafe(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function toIso(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toISOString();
}
export function monthKey(value) {
  const d = value ? new Date(value) : new Date();
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 7);
}

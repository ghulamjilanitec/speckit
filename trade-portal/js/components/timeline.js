import { escapeHtml } from '../utils/dom.js';
import { dateTime } from '../utils/formatters.js';

/** stages: [{ label, state: 'done'|'current'|'pending', detail?, timestamp? }] */
export function timelineHtml(stages) {
  return `<ol class="timeline">${stages.map(s => `
    <li class="${escapeHtml(s.state || 'pending')}">
      <strong>${escapeHtml(s.label)}</strong>
      ${s.timestamp ? `<span>${escapeHtml(dateTime(s.timestamp))}</span>` : ''}
      ${s.detail ? `<div class="text-muted" style="font-size:12px">${escapeHtml(s.detail)}</div>` : ''}
    </li>`).join('')}</ol>`;
}

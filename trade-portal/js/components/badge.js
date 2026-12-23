import { badge } from '../utils/formatters.js';

export function statusBadge(status, text) { return badge(status, text); }
export function renderBadges(root = document) {
  root.querySelectorAll('[data-status]').forEach(node => {
    node.innerHTML = badge(node.dataset.status, node.dataset.label);
  });
}

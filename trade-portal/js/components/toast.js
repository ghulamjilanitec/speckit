import { escapeHtml } from '../utils/dom.js';

export function showToast(message, type = 'info', duration = 4200) {
  let stack = document.getElementById('toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.id = 'toast-stack';
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span>${escapeHtml(message)}</span><button type="button" aria-label="Dismiss">&times;</button>`;
  toast.querySelector('button').addEventListener('click', () => toast.remove());
  stack.appendChild(toast);
  if (duration) setTimeout(() => toast.remove(), duration);
  return toast;
}

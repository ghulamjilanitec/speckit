import { escapeHtml } from '../utils/dom.js';

let backdrop = null;

function ensureBackdrop() {
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.className = 'modal-backdrop';
    backdrop.id = 'modal-backdrop';
    backdrop.setAttribute('role', 'dialog');
    backdrop.setAttribute('aria-modal', 'true');
    document.body.appendChild(backdrop);
  }
  return backdrop;
}
export function closeModal() {
  if (backdrop) backdrop.classList.remove('open');
}
export function openModal({ title, bodyHtml = '', confirmText = 'Confirm', cancelText = 'Cancel', onConfirm }) {
  const root = ensureBackdrop();
  root.innerHTML = `
    <div class="modal">
      <div class="modal-header"><h3>${escapeHtml(title)}</h3><button type="button" class="icon-btn" data-close aria-label="Close">&times;</button></div>
      <div class="modal-body">${bodyHtml}</div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-close>${escapeHtml(cancelText)}</button>
        <button type="button" class="btn btn-primary" data-confirm>${escapeHtml(confirmText)}</button>
      </div>
    </div>`;
  root.classList.add('open');
  root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeModal));
  root.addEventListener('click', function handler(e) { if (e.target === root) { closeModal(); root.removeEventListener('click', handler); } });
  root.querySelector('[data-confirm]').addEventListener('click', async () => {
    try {
      const result = await onConfirm?.(root);
      if (result !== false) closeModal();
    } catch (err) { /* caller handles errors; keep modal open */ }
  });
  return root;
}
export function confirmDialog({ title = 'Confirm action', message = 'Are you sure?', confirmText = 'Confirm', danger = false }) {
  return new Promise(resolve => {
    const root = ensureBackdrop();
    root.innerHTML = `
      <div class="modal" style="max-width:420px">
        <div class="modal-header"><h3>${escapeHtml(title)}</h3><button type="button" class="icon-btn" data-close aria-label="Close">&times;</button></div>
        <div class="modal-body"><p>${escapeHtml(message)}</p></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-close>Cancel</button>
          <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>${escapeHtml(confirmText)}</button>
        </div>
      </div>`;
    root.classList.add('open');
    const done = value => { closeModal(); resolve(value); };
    root.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', () => done(false)));
    root.querySelector('[data-confirm]').addEventListener('click', () => done(true));
  });
}

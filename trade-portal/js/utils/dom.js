/** Safe DOM helpers used by page modules. */
export function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined) continue;
    if (key === 'class') node.className = value;
    else if (key === 'html') node.innerHTML = value;
    else if (key === 'text') node.textContent = value;
    else if (key.startsWith('on') && typeof value === 'function') node.addEventListener(key.slice(2), value);
    else if (key === 'value') node.value = value;
    else node.setAttribute(key, value);
  }
  for (const child of [].concat(children)) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function qs(selector, root = document) { return root.querySelector(selector); }
export function qsa(selector, root = document) { return Array.from(root.querySelectorAll(selector)); }
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export function setHtml(target, html) {
  const node = typeof target === 'string' ? qs(target) : target;
  if (node) node.innerHTML = html;
  return node;
}
export function pageParam(name) { return new URLSearchParams(location.search).get(name) || ''; }
export function currentPage() { return (location.pathname.split('/').pop() || 'index.html'); }
export function showLoading(target, message = 'Loading data...') {
  setHtml(target, `<div class="loading-state"><div class="spinner"></div><strong>${escapeHtml(message)}</strong></div>`);
}
export function showEmpty(target, title = 'No records found', detail = 'Try adjusting your filters or create a new record.') {
  setHtml(target, `<div class="empty-state"><strong>${escapeHtml(title)}</strong><span>${escapeHtml(detail)}</span></div>`);
}

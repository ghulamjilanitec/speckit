import { escapeHtml, showEmpty } from '../utils/dom.js';

/**
 * Reusable sortable/searchable/paginated table renderer.
 * columns: [{ key, label, render?(row), sortable?: boolean, class?: string }]
 */
export function renderTable({ container, columns, rows, pageSize = 10, emptyMessage = 'No records found', onRowClick }) {
  const host = typeof container === 'string' ? document.querySelector(container) : container;
  if (!host) return null;
  const state = { rows: [...rows], query: '', sortKey: '', sortDir: 'asc', page: 0 };

  function render() {
    let data = state.rows;
    if (state.query) {
      const q = state.query.toLowerCase();
      data = data.filter(row => columns.some(c => String(row[c.key] ?? '').toLowerCase().includes(q)));
    }
    if (state.sortKey) {
      data.sort((a, b) => {
        const av = a[state.sortKey] ?? '', bv = b[state.sortKey] ?? '';
        const cmp = av < bv ? -1 : av > bv ? 1 : 0;
        return state.sortDir === 'desc' ? -cmp : cmp;
      });
    }
    const pages = Math.max(1, Math.ceil(data.length / pageSize));
    if (state.page >= pages) state.page = pages - 1;
    const start = state.page * pageSize;
    const visible = data.slice(start, start + pageSize);
    if (!data.length) {
      showEmpty(host, emptyMessage, state.query ? 'No rows match your search.' : 'Create a record to get started.');
      return;
    }
    const headers = columns.map(c => `<th class="${c.sortable !== false ? 'sortable' : ''} ${c.class || ''}" data-sort="${escapeHtml(c.key)}">${escapeHtml(c.label)}${state.sortKey === c.key ? (state.sortDir === 'asc' ? ' ▲' : ' ▼') : ''}</th>`).join('');
    const body = visible.map((row, i) => `<tr data-index="${start + i}" ${onRowClick ? 'style="cursor:pointer"' : ''}>${columns.map(c => `<td class="${c.class || ''}">${c.render ? c.render(row) : escapeHtml(row[c.key] ?? '—')}</td>`).join('')}</tr>`).join('');
    host.innerHTML = `
      <div class="table-toolbar">
        <input type="search" class="table-search" placeholder="Search table..." aria-label="Search table" value="${escapeHtml(state.query)}">
        <span class="text-muted">${data.length} record${data.length === 1 ? '' : 's'}</span>
      </div>
      <div class="table-wrap"><table class="data-table"><thead><tr>${headers}</tr></thead><tbody>${body}</tbody></table></div>
      <div class="pagination">
        <span>Showing ${start + 1}–${Math.min(start + pageSize, data.length)} of ${data.length}</span>
        <div class="pagination-buttons">
          <button type="button" class="btn btn-secondary btn-sm" data-page="prev" ${state.page === 0 ? 'disabled' : ''}>Previous</button>
          <span>Page ${state.page + 1} / ${pages}</span>
          <button type="button" class="btn btn-secondary btn-sm" data-page="next" ${state.page >= pages - 1 ? 'disabled' : ''}>Next</button>
        </div>
      </div>`;
    host.querySelector('.table-search').addEventListener('input', e => { state.query = e.target.value; state.page = 0; render(); });
    host.querySelectorAll('th[data-sort]').forEach(th => th.addEventListener('click', () => {
      const key = th.dataset.sort;
      if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = key; state.sortDir = 'asc'; }
      render();
    }));
    host.querySelector('[data-page="prev"]')?.addEventListener('click', () => { state.page--; render(); });
    host.querySelector('[data-page="next"]')?.addEventListener('click', () => { state.page++; render(); });
    if (onRowClick) {
      host.querySelectorAll('tbody tr').forEach(tr => tr.addEventListener('click', () => onRowClick(data[Number(tr.dataset.index)])));
    }
  }
  render();
  return { render, setRows(next) { state.rows = next; state.page = 0; render(); }, state };
}

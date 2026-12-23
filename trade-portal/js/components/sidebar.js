import { NAV_ITEMS, ROLE_LABELS } from '../config/roles.js';
import { can } from '../utils/permissions.js';
import { APP_CONFIG } from '../config/app.config.js';
import { escapeHtml } from '../utils/dom.js';

let collapsed = false;
try { collapsed = sessionStorage.getItem('tradeport:sidebar') === 'collapsed'; } catch (_) {}

const ICONS = {
  grid: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  receipt: '<path d="M4 2v20l3-2 3 2 2-2 2 2 3-2 3 2V2l-3 2-3-2-2 2-2-2-3 2z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  badge: '<circle cx="12" cy="8" r="6"/><path d="M8 13l-2 9 6-3 6 3-2-9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4-4"/>',
  chart: '<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  ledger: '<rect x="4" y="3" width="16" height="18" rx="2"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="13" y2="16"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 0 1 6 0c0 2-3 2-3 4"/><path d="M12 17h.01"/>',
  shield: '<path d="M12 2l8 4v6c0 5-3 8-8 10-5-2-8-5-8-10V6z"/>',
  cog: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10l2 2M19 5l-2 2M7 17l-2 2"/>'
};

function icon(name) {
  return `<svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ICONS.grid}</svg>`;
}

export const Sidebar = {
  isCollapsed() { return collapsed; },
  toggle() {
    collapsed = !collapsed;
    try { sessionStorage.setItem('tradeport:sidebar', collapsed ? 'collapsed' : 'expanded'); } catch (_) {}
    const sidebar = document.getElementById('sidebar');
    const main = document.getElementById('main-area');
    if (sidebar) {
      sidebar.classList.toggle('collapsed', collapsed);
      sidebar.classList.toggle('open', !collapsed);
    }
    if (main) main.classList.toggle('expanded', collapsed);
  },
  render(user, activePage) {
    const items = NAV_ITEMS.filter(item => can(user, item.permission));
    const links = items.map(item => `<a class="nav-link ${item.href === activePage ? 'active' : ''}" href="${item.href}" ${item.href === activePage ? 'aria-current="page"' : ''}>${icon(item.icon)}<span>${escapeHtml(item.label)}</span></a>`).join('');
    const node = document.getElementById('sidebar');
    if (node) {
      node.classList.toggle('collapsed', collapsed);
      node.innerHTML = `
        <a class="sidebar-brand" href="dashboard.html" aria-label="${escapeHtml(APP_CONFIG.name)} home">
          <span class="brand-mark" aria-hidden="true">TP</span>
          <span><span class="brand-name">${escapeHtml(APP_CONFIG.name)}</span><span class="brand-sub">${escapeHtml(APP_CONFIG.tagline)}</span></span>
        </a>
        <nav class="sidebar-nav" aria-label="Main navigation">
          <div class="nav-section">Workspace</div>
          ${links}
        </nav>
        <div class="sidebar-footer">
          <strong>${escapeHtml(user.displayName || user.email)}</strong><br>
          ${escapeHtml(ROLE_LABELS[user.role] || user.role)}<br>
          ${escapeHtml(APP_CONFIG.name)} v${escapeHtml(APP_CONFIG.version)}
        </div>`;
    }
    const main = document.getElementById('main-area');
    if (main) main.classList.toggle('expanded', collapsed);
  }
};

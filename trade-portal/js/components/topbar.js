import { ROLE_LABELS } from '../config/roles.js';
import { dateTime, badge } from '../utils/formatters.js';
import { escapeHtml } from '../utils/dom.js';
import { DataService } from '../services/db-service.js';
import { AuthService } from '../services/auth-service.js';
import { canAccessOrg } from '../utils/permissions.js';

export const Topbar = {
  async render(user, pageTitle) {
    const node = document.getElementById('topbar');
    if (!node) return;
    node.innerHTML = `
      <button class="icon-btn" type="button" id="nav-toggle" aria-label="Toggle navigation" aria-expanded="false">&#9776;</button>
      <span class="topbar-title">${escapeHtml(pageTitle)}</span>
      <form class="topbar-search" id="global-search" role="search">
        <span class="search-icon" aria-hidden="true">&#9906;</span>
        <label class="sr-only" for="global-search-input">Search by GD or challan reference</label>
        <input id="global-search-input" type="search" placeholder="Search GD / Challan no..." autocomplete="off">
      </form>
      <div class="topbar-menu">
        <button class="icon-btn" type="button" id="notif-toggle" aria-label="Notifications" aria-expanded="false">&#128276;<span id="notif-count" class="badge badge-danger" style="display:none"></span></button>
        <div class="popover" id="notif-popover"><div class="popover-header">Notifications</div><div id="notif-list"></div><a class="popover-item" href="profile.html">Notification settings</a></div>
      </div>
      <div class="topbar-menu">
        <button class="icon-btn" type="button" id="profile-toggle" aria-label="User profile menu" aria-expanded="false">&#128100;</button>
        <div class="popover" id="profile-popover">
          <div class="popover-header">${escapeHtml(user.displayName || user.email)}<br><span class="text-muted" style="font-weight:400">${escapeHtml(ROLE_LABELS[user.role] || user.role)}</span></div>
          <a class="popover-item" href="profile.html">My Profile</a>
          <a class="popover-item" href="settings.html">Settings</a>
          <button class="popover-item" id="logout-btn" type="button">Sign Out</button>
        </div>
      </div>`;

    document.getElementById('nav-toggle')?.addEventListener('click', () => {
      const sidebar = document.getElementById('sidebar');
      sidebar?.classList.toggle('open');
    });
    document.getElementById('global-search')?.addEventListener('submit', e => {
      e.preventDefault();
      const q = document.getElementById('global-search-input')?.value.trim() || '';
      location.href = `tracking.html${q ? '?q=' + encodeURIComponent(q) : ''}`;
    });
    const bindPopover = (btnId, popId) => {
      const btn = document.getElementById(btnId), pop = document.getElementById(popId);
      btn?.addEventListener('click', e => {
        e.stopPropagation();
        document.querySelectorAll('.popover').forEach(p => { if (p !== pop) p.classList.remove('open'); });
        pop?.classList.toggle('open');
        btn.setAttribute('aria-expanded', String(Boolean(pop?.classList.contains('open'))));
      });
    };
    bindPopover('notif-toggle', 'notif-popover');
    bindPopover('profile-toggle', 'profile-popover');
    document.addEventListener('click', () => document.querySelectorAll('.popover').forEach(p => p.classList.remove('open')));
    document.getElementById('logout-btn')?.addEventListener('click', async () => {
      await AuthService.logout();
      location.href = 'login.html';
    });
    await this.loadNotifications(user);
  },
  async loadNotifications(user) {
    const all = await DataService.queryAll('notifications', []);
    const visible = all.filter(n => canAccessOrg(user, n.organizationId) && (!n.userId || n.userId === user.id));
    const unread = visible.filter(n => !n.isRead);
    const count = document.getElementById('notif-count');
    if (count) {
      count.textContent = String(unread.length);
      count.style.display = unread.length ? 'inline-block' : 'none';
    }
    const list = document.getElementById('notif-list');
    if (list) {
      const recent = visible.sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1).slice(0, 6);
      list.innerHTML = recent.length
        ? recent.map(n => `<button class="popover-item" type="button" data-notif-id="${escapeHtml(n.id)}"><strong>${escapeHtml(n.title)}</strong> ${n.isRead ? '' : badge('info', 'New')}<br><span class="text-muted">${escapeHtml(n.message)}</span><br><span class="text-muted">${dateTime(n.createdAt)}</span></button>`).join('')
        : '<div class="empty-state" style="padding:18px">No notifications</div>';
      list.querySelectorAll('[data-notif-id]').forEach(btn => btn.addEventListener('click', async () => {
        await DataService.update('notifications', btn.dataset.notifId, { isRead: true });
        await this.loadNotifications(user);
      }));
    }
  }
};

import { APP_CONFIG } from './config/app.config.js';
import { PAGE_ROLES, ROLE_LABELS } from './config/roles.js';
import { DataService, isDemoMode } from './services/db-service.js';
import { AuthService } from './services/auth-service.js';
import { AuditService } from './services/audit-service.js';
import { Sidebar } from './components/sidebar.js';
import { Topbar } from './components/topbar.js';
import { showToast } from './components/toast.js';
import { currentPage, escapeHtml, qs } from './utils/dom.js';

export let sessionUser = null;
export function getSessionUser() { return sessionUser; }

const PAGE_META = {
  'dashboard.html': { title: 'Dashboard', module: './modules/dashboard.js', init: 'initDashboardPage' },
  'declarations.html': { title: 'Goods Declarations', module: './modules/declarations.js', init: 'initDeclarationsPage' },
  'declaration-new.html': { title: 'New Goods Declaration', module: './modules/declarations.js', init: 'initDeclarationFormPage' },
  'declaration-detail.html': { title: 'Declaration Details', module: './modules/declarations.js', init: 'initDeclarationDetailPage' },
  'challans.html': { title: 'Challans', module: './modules/challans.js', init: 'initChallansPage' },
  'challan-detail.html': { title: 'Challan Details', module: './modules/challans.js', init: 'initChallanDetailPage' },
  'payments.html': { title: 'Payments', module: './modules/payments.js', init: 'initPaymentsPage' },
  'lpco.html': { title: 'LPCO Applications', module: './modules/lpco.js', init: 'initLpcoPage' },
  'documents.html': { title: 'Document Management', module: './modules/documents.js', init: 'initDocumentsPage' },
'accounts.html': { title: 'Accounts & Ledger', module: './modules/accounts.js', init: 'initAccountsPage' },
  'tracking.html': { title: 'Declaration Tracking', module: './modules/tracking.js', init: 'initTrackingPage' },
  'reports.html': { title: 'Reports & Analytics', module: './modules/reports.js', init: 'initReportsPage' },
  'admin.html': { title: 'Admin Panel', module: './modules/admin.js', init: 'initAdminPage' },
  'support.html': { title: 'Support Tickets', module: './modules/support.js', init: 'initSupportPage' },
  'profile.html': { title: 'My Profile', module: './modules/auth.js', init: 'initProfilePage' },
  'settings.html': { title: 'Settings', module: './modules/admin.js', init: 'initSettingsPage' }
};

const AUTH_PAGES = ['login.html', 'register.html', 'forgot-password.html', 'index.html'];
const AUTH_INIT = {
  'login.html': 'initLoginPage',
  'register.html': 'initRegisterPage',
  'forgot-password.html': 'initForgotPasswordPage'
};

function renderDemoBanner() {
  const host = document.getElementById('demo-banner');
  if (!host) return;
  if (isDemoMode()) {
    host.innerHTML = `<span>&#9432; DEMO MODE — Fictional sample data only. Not affiliated with any government authority or bank. All payments are simulated.</span>
      <span class="nowrap">${escapeHtml(APP_CONFIG.name)} v${escapeHtml(APP_CONFIG.version)}</span>`;
    host.style.display = 'flex';
  } else {
    host.style.display = 'none';
  }
}

function renderBreadcrumb(title) {
  const node = document.getElementById('breadcrumb');
  if (node) node.innerHTML = `<a href="dashboard.html">Home</a> &rsaquo; <span>${escapeHtml(title)}</span>`;
}

export async function initApp() {
  const page = currentPage();
  if (page === 'index.html') {
    location.replace('login.html');
    return;
  }
  await DataService.ready();
  const authUser = AuthService.getCurrentUser();
  sessionUser = authUser ? await AuthService.getProfile(authUser) : null;

  if (AUTH_PAGES.includes(page)) {
    renderDemoBanner();
    if (sessionUser && page === 'login.html') {
      const next = new URLSearchParams(location.search).get('next');
      location.replace(next && PAGE_META[next] ? next : 'dashboard.html');
      return;
    }
    if (AUTH_INIT[page]) {
      const mod = await import('./modules/auth.js');
      await mod[AUTH_INIT[page]]();
    }
    return;
  }

  if (!sessionUser) {
    location.replace(`login.html?next=${encodeURIComponent(page + location.search)}`);
    return;
  }

  const allowed = PAGE_ROLES[page];
  if (allowed && !allowed.includes(sessionUser.role)) {
    await AuditService.log({
      actor: sessionUser,
      action: 'ROUTE_ACCESS_DENIED',
      entityType: 'page',
      entityId: page,
      summary: `Denied access to ${page} for role ${ROLE_LABELS[sessionUser.role] || sessionUser.role}`,
      outcome: 'denied'
    }).catch(() => {});
    showToast('You are not authorized to access this page.', 'error');
    location.replace('dashboard.html');
    return;
  }

  const meta = PAGE_META[page];
  if (!meta) return;
  document.title = `${meta.title} | ${APP_CONFIG.name}`;
  renderDemoBanner();
  Sidebar.render(sessionUser, page);
  renderBreadcrumb(meta.title);
  await Topbar.render(sessionUser, meta.title);
  try {
    const mod = await import(meta.module);
    if (typeof mod[meta.init] === 'function') await mod[meta.init](sessionUser);
  } catch (err) {
    console.error('Page initialization failed:', err);
    showToast(`Unable to load ${meta.title}: ${err.message}`, 'error');
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { initApp(); }, { once: true });
  } else {
    initApp();
  }
}

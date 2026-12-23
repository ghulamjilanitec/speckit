import { ENUMS } from './app.config.js';

const R = ENUMS.Role;

export const ROLE_LABELS = {
  [R.SUPER_ADMIN]: 'Super Administrator',
  [R.ADMIN]: 'Administrator',
  [R.IMPORTER]: 'Importer',
  [R.EXPORTER]: 'Exporter',
  [R.CLEARING_AGENT]: 'Customs Clearing Agent',
  [R.FINANCE_OFFICER]: 'Finance Officer',
  [R.DOCUMENT_OFFICER]: 'Document Officer'
};

/** Capability matrix mirrored by firebase/firestore.rules and storage.rules */
export const PERMISSIONS = {
  manage_users: [R.SUPER_ADMIN, R.ADMIN],
  manage_organizations: [R.SUPER_ADMIN, R.ADMIN],
  view_all_organizations: [R.SUPER_ADMIN, R.ADMIN],
  view_audit_logs: [R.SUPER_ADMIN, R.ADMIN],
  admin_panel: [R.SUPER_ADMIN, R.ADMIN],
  create_declaration: [R.SUPER_ADMIN, R.ADMIN, R.IMPORTER, R.EXPORTER, R.CLEARING_AGENT],
  edit_draft_declaration: [R.SUPER_ADMIN, R.ADMIN, R.IMPORTER, R.EXPORTER, R.CLEARING_AGENT],
  submit_declaration: [R.SUPER_ADMIN, R.ADMIN, R.IMPORTER, R.EXPORTER, R.CLEARING_AGENT],
  assess_declaration: [R.SUPER_ADMIN, R.ADMIN],
  approve_declaration: [R.SUPER_ADMIN, R.ADMIN],
  generate_challan: [R.SUPER_ADMIN, R.ADMIN, R.FINANCE_OFFICER],
  record_payment: [R.SUPER_ADMIN, R.ADMIN, R.FINANCE_OFFICER],
  upload_document: [R.SUPER_ADMIN, R.ADMIN, R.IMPORTER, R.EXPORTER, R.CLEARING_AGENT, R.DOCUMENT_OFFICER],
  review_document: [R.SUPER_ADMIN, R.ADMIN, R.DOCUMENT_OFFICER],
  apply_lpco: [R.SUPER_ADMIN, R.ADMIN, R.IMPORTER, R.EXPORTER, R.CLEARING_AGENT],
  review_lpco: [R.SUPER_ADMIN, R.ADMIN, R.DOCUMENT_OFFICER],
  view_reports: [R.SUPER_ADMIN, R.ADMIN, R.FINANCE_OFFICER],
  manage_tickets: [R.SUPER_ADMIN, R.ADMIN],
  create_ticket: Object.values(R),
  view_dashboard: Object.values(R),
  view_tracking: Object.values(R),
  view_notifications: Object.values(R)
};

export const PAGE_ROLES = {
  'login.html': null,
  'register.html': null,
  'forgot-password.html': null,
  'index.html': null,
  'dashboard.html': Object.values(R),
  'declarations.html': Object.values(R),
  'declaration-new.html': PERMISSIONS.create_declaration,
  'declaration-detail.html': Object.values(R),
  'challans.html': Object.values(R),
  'challan-detail.html': Object.values(R),
  'payments.html': Object.values(R),
  'lpco.html': Object.values(R),
  'documents.html': Object.values(R),
  'tracking.html': PERMISSIONS.view_tracking,
  'reports.html': PERMISSIONS.view_reports,
  'accounts.html': PERMISSIONS.view_dashboard,
  'admin.html': PERMISSIONS.admin_panel,
  'support.html': Object.values(R),
  'profile.html': Object.values(R),
  'settings.html': Object.values(R)
};

export const NAV_ITEMS = [
  { key: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'grid', permission: 'view_dashboard' },
  { key: 'declarations', label: 'Goods Declarations', href: 'declarations.html', icon: 'file', permission: 'create_declaration' },
  { key: 'challans', label: 'Challans', href: 'challans.html', icon: 'receipt', permission: 'view_dashboard' },
  { key: 'payments', label: 'Payments', href: 'payments.html', icon: 'card', permission: 'view_dashboard' },
  { key: 'documents', label: 'Documents', href: 'documents.html', icon: 'folder', permission: 'view_dashboard' },
  { key: 'lpco', label: 'LPCO Applications', href: 'lpco.html', icon: 'badge', permission: 'view_dashboard' },
  { key: 'tracking', label: 'Tracking', href: 'tracking.html', icon: 'search', permission: 'view_tracking' },
  { key: 'reports', label: 'Reports & Analytics', href: 'reports.html', icon: 'chart', permission: 'view_reports' },
  { key: 'accounts', label: 'Accounts & Ledger', href: 'accounts.html', icon: 'ledger', permission: 'view_dashboard' },
  { key: 'support', label: 'Support Tickets', href: 'support.html', icon: 'help', permission: 'create_ticket' },
  { key: 'admin', label: 'Admin Panel', href: 'admin.html', icon: 'shield', permission: 'admin_panel' },
  { key: 'settings', label: 'Settings', href: 'settings.html', icon: 'cog', permission: 'view_dashboard' }
];

import { DataService } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { Notifications } from './notifications.js';
import { ENUMS } from '../config/app.config.js';
import { assertPermission, can, filterByOrg } from '../utils/permissions.js';
import { generateReference, uid } from '../utils/id.js';
import { required, oneOf } from '../utils/validators.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { badge, date, dateTime, label } from '../utils/formatters.js';
import { renderTable } from '../components/table.js';
import { showToast } from '../components/toast.js';
import { openModal } from '../components/modal.js';

export async function generateTicketNumber() {
  const existing = await DataService.queryAll('supportTickets', []);
  return generateReference('TKT', existing.map(t => t.ticketNumber));
}

export async function createTicket({ category = 'Declaration', subject, description, priority = 'medium' }, actor) {
  assertPermission(actor, 'create_ticket');
  const errors = {};
  for (const [key, name] of [['subject', 'Subject'], ['description', 'Description']]) {
    const m = required(fieldsValue(key, { subject, description }), name);
    if (m) errors[key] = m;
  }
  if (oneOf(category, ['Declaration', 'Payments', 'Documents', 'LPCO', 'Account', 'Other'], 'Category')) errors.category = 'Invalid category';
  if (oneOf(priority, ENUMS.Priority, 'Priority')) errors.priority = 'Invalid priority';
  if (Object.keys(errors).length) throw Object.assign(new Error(Object.values(errors).join(' · ')), { code: 'VALIDATION_FAILED', errors });
  const ticketNumber = await generateTicketNumber();
  const record = await DataService.create('supportTickets', {
    id: uid('tkt'),
    ticketNumber,
    organizationId: actor.organizationId,
    createdByUserId: actor.id,
    category,
    subject: String(subject).trim(),
    description: String(description).trim(),
    status: 'open',
    priority,
    assignedTo: '',
    resolutionNote: ''
  }, { actorId: actor?.id });
  await Notifications.dispatch({
    organizationId: actor.organizationId, roleTarget: 'admin', type: 'support_ticket',
    title: 'New support ticket', message: `${ticketNumber}: ${record.subject}`,
    entityType: 'supportTicket', entityId: record.id
  });
  await AuditService.log({
    actor, action: 'SUPPORT_TICKET_CREATED', entityType: 'supportTicket', entityId: record.id,
    summary: `Opened ${ticketNumber}`, organizationId: actor.organizationId,
    after: { status: 'open', priority }
  });
  return record;
}
function fieldsValue(key, obj) { return obj[key]; }

export async function getTicket(id, actor) {
  const ticket = await DataService.getById('supportTickets', id);
  if (!ticket) return null;
  if (!can(actor, 'manage_tickets') && ticket.organizationId !== actor.organizationId) {
    throw Object.assign(new Error('Access denied: ticket belongs to another organization'), { code: 'PERMISSION_DENIED' });
  }
  return ticket;
}

export function filterTickets(records, filters = {}) {
  let items = [...records];
  if (filters.status) items = items.filter(t => t.status === filters.status);
  if (filters.q) {
    const q = String(filters.q).toLowerCase();
    items = items.filter(t => [t.ticketNumber, t.subject, t.description, t.category].some(v => String(v || '').toLowerCase().includes(q)));
  }
  return items;
}

export async function listTickets(actor, filters = {}) {
  const all = filterByOrg(await DataService.queryAll('supportTickets', []), actor);
  return filterTickets(all, filters).sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
}

export async function resolveTicket(id, { status = 'resolved', assignedTo = '', resolutionNote = '' }, actor) {
  assertPermission(actor, 'manage_tickets');
  const ticket = await DataService.getById('supportTickets', id);
  if (!ticket) throw Object.assign(new Error('Ticket not found'), { code: 'NOT_FOUND' });
  if (!ENUMS.TicketStatus.includes(status)) throw Object.assign(new Error('Invalid ticket status'), { code: 'VALIDATION_FAILED' });
  if (['resolved', 'closed'].includes(status) && !String(resolutionNote).trim()) {
    throw Object.assign(new Error('Resolution note is required'), { code: 'VALIDATION_FAILED' });
  }
  const updated = await DataService.update('supportTickets', id, {
    status, assignedTo: assignedTo || actor.id, resolutionNote: String(resolutionNote).trim()
  }, { actorId: actor?.id });
  await Notifications.notifyOrg(ticket.organizationId, {
    type: 'support_update', title: `Ticket ${label(status)}`,
    message: `${ticket.ticketNumber}: ${updated.resolutionNote || label(status)}`,
    entityType: 'supportTicket', entityId: id
  });
  await AuditService.log({
    actor, action: 'SUPPORT_TICKET_UPDATED', entityType: 'supportTicket', entityId: id,
    summary: `${ticket.ticketNumber} → ${label(status)}`, organizationId: ticket.organizationId,
    before: { status: ticket.status }, after: { status, resolutionNote: updated.resolutionNote }
  });
  return updated;
}

export async function initSupportPage(user) {
  const tickets = await listTickets(user, {});
  const host = qs('#page-body');
  host.innerHTML = `
    <div class="page-header"><div><h1>Support Tickets</h1><p>Submit questions and track resolutions with your organization</p></div></div>
    <div class="grid grid-2">
      <div class="card"><div class="card-header"><h3>Open a Ticket</h3></div>
        <form id="ticket-form" novalidate>
          <div class="form-row">
            <div class="form-group"><label for="tkt-category">Category *</label>
              <select id="tkt-category" name="category"><option>Declaration</option><option>Payments</option><option>Documents</option><option>LPCO</option><option>Account</option><option>Other</option></select></div>
            <div class="form-group"><label for="tkt-priority">Priority *</label>
              <select id="tkt-priority" name="priority">${ENUMS.Priority.map(p => `<option value="${p}">${escapeHtml(label(p))}</option>`).join('')}</select></div>
          </div>
          <div class="form-group"><label for="tkt-subject">Subject *</label><input id="tkt-subject" name="subject" required></div>
          <div class="form-group"><label for="tkt-description">Description *</label><textarea id="tkt-description" name="description" rows="4" required></textarea></div>
          <div id="tkt-alert"></div>
          <button class="btn btn-primary" type="submit">Submit Ticket</button>
        </form>
      </div>
      <div class="card"><div class="card-header"><h3>Your Tickets (${tickets.length})</h3></div>
        ${tickets.length ? tickets.slice(0, 6).map(t => `<div class="alert ${t.status === 'resolved' ? 'alert-success' : 'alert-info'}">
          <strong>${escapeHtml(t.ticketNumber)} — ${escapeHtml(t.subject)}</strong> ${badge(t.status)}<br>
          <span class="text-muted">${date(t.createdAt)} · ${escapeHtml(t.category)} · ${escapeHtml(label(t.priority))}</span>
          ${t.resolutionNote ? `<div class="mt-1"><strong>Resolution:</strong> ${escapeHtml(t.resolutionNote)}</div>` : ''}
        </div>`).join('') : '<div class="empty-state">No tickets submitted yet</div>'}
      </div>
    </div>
    <div class="card mt-3"><div class="card-header"><h3>All Organization Tickets</h3></div><div id="tkt-table"></div></div>`;

  qs('#ticket-form').addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    try {
      const created = await createTicket(data, user);
      showToast(`Created ${created.ticketNumber}`, 'success');
      initSupportPage(user);
    } catch (err) { qs('#tkt-alert').innerHTML = `<div class="alert alert-danger">${escapeHtml(err.message)}</div>`; }
  });

  const columns = [
    { key: 'ticketNumber', label: 'Ticket' }, { key: 'subject', label: 'Subject' },
    { key: 'category', label: 'Category' }, { key: 'priority', label: 'Priority', render: t => badge(t.priority) },
    { key: 'status', label: 'Status', render: t => badge(t.status) },
    { key: 'createdAt', label: 'Created', render: t => date(t.createdAt) },
    { key: 'actions', label: 'Actions', sortable: false, render: t => `<button class="btn btn-secondary btn-sm" type="button" data-view="${escapeHtml(t.id)}">Details</button>` }
  ];
  renderTable({ container: '#tkt-table', columns, rows: tickets, pageSize: 8, emptyMessage: 'No tickets found' });
  host.querySelectorAll('[data-view]').forEach(btn => btn.addEventListener('click', () => {
    const t = tickets.find(x => x.id === btn.dataset.view);
    openModal({
      title: `${t.ticketNumber} — ${t.subject}`,
      bodyHtml: `<p>${escapeHtml(t.description)}</p>
        <p class="text-muted">Status: ${badge(t.status)} · Created: ${dateTime(t.createdAt)}</p>
        ${t.resolutionNote ? `<div class="alert alert-success"><strong>Resolution:</strong> ${escapeHtml(t.resolutionNote)}</div>` : ''}`,
      confirmText: 'Close'
    });
  }));
}

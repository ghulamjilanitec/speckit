import { AuthService } from '../services/auth-service.js';
import { DataService, isDemoMode } from '../services/db-service.js';
import { AuditService } from '../services/audit-service.js';
import { ROLE_LABELS } from '../config/roles.js';
import { APP_CONFIG } from '../config/app.config.js';
import { email as checkEmail, password as checkPassword, ntn as checkNtn, cnic as checkCnic, required } from '../utils/validators.js';
import { escapeHtml, qs } from '../utils/dom.js';
import { showToast } from '../components/toast.js';
import { dateTime } from '../utils/formatters.js';

function fieldError(groupId, errorId, message) {
  qs(groupId)?.classList.toggle('has-error', Boolean(message));
  if (qs(errorId)) qs(errorId).textContent = message || '';
}
function formAlert(message, type = 'danger') {
  const host = qs('#form-alert');
  if (host) host.innerHTML = message ? `<div class="alert alert-${type}">${escapeHtml(message)}</div>` : '';
}

export async function initLoginPage() {
  const form = qs('#login-form');
  if (!form) return;
  if (isDemoMode()) {
    const users = await DataService.queryAll('users', []);
    const panel = qs('#demo-role-panel');
    if (panel) {
      panel.innerHTML = `<div class="alert alert-info" style="margin-bottom:8px"><strong>Quick demo sign-in</strong> (one-click role switch)</div>
        <div class="role-switcher">${users.map(u => `<button type="button" class="role-chip" data-user="${escapeHtml(u.id)}"><strong>${escapeHtml(ROLE_LABELS[u.role] || u.role)}</strong><br>${escapeHtml(u.displayName)}</button>`).join('')}</div>`;
      panel.querySelectorAll('[data-user]').forEach(btn => btn.addEventListener('click', async () => {
        try {
          const user = await AuthService.demoSwitchRole(btn.dataset.user);
          showToast(`Signed in as ${user.displayName} (${ROLE_LABELS[user.role]})`, 'success');
          location.href = 'dashboard.html';
        } catch (err) { showToast(err.message, 'error'); }
      }));
    }
  }
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const emailValue = qs('#email').value.trim();
    const passValue = qs('#password').value;
    const eErr = checkEmail(emailValue), pErr = required(passValue, 'Password');
    fieldError('#group-email', '#error-email', eErr);
    fieldError('#group-password', '#error-password', pErr);
    if (eErr || pErr) return;
    const btn = qs('#login-submit');
    btn.disabled = true; btn.textContent = 'Signing in...';
    formAlert('');
    try {
      const user = await AuthService.login(emailValue, passValue);
      await AuditService.log({ actor: user, action: 'USER_LOGIN', entityType: 'user', entityId: user.id, summary: 'User signed in', outcome: 'success' });
      const next = new URLSearchParams(location.search).get('next');
      location.href = next && next !== 'login.html' ? next : 'dashboard.html';
    } catch (err) {
      formAlert(err.message);
      btn.disabled = false; btn.textContent = 'Sign In';
    }
  });
}

export async function initRegisterPage() {
  const form = qs('#register-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    const errors = {
      displayName: required(data.displayName, 'Full name'),
      email: checkEmail(data.email),
      password: checkPassword(data.password),
      companyName: required(data.companyName, 'Company name'),
      ntn: checkNtn(data.ntn),
      city: required(data.city, 'City'),
      address: required(data.address, 'Address'),
      contactPhone: required(data.contactPhone, 'Contact phone')
    };
    if (data.confirmPassword !== data.password) errors.confirmPassword = 'Passwords do not match';
    if (data.repCnic && checkCnic(data.repCnic)) errors.repCnic = checkCnic(data.repCnic);
    const first = Object.entries(errors).find(([, v]) => v);
    if (first) { formAlert(`${first[0]}: ${first[1]}`); qs(`[name="${first[0]}"]`)?.focus(); return; }
    formAlert('');
    try {
      const user = await AuthService.register({
        displayName: data.displayName, email: data.email, password: data.password,
        role: data.role,
        organization: {
          name: data.companyName, ntn: data.ntn, type: data.type, city: data.city,
          address: data.address, contactPhone: data.contactPhone, repCnic: data.repCnic || ''
        }
      });
      showToast(isDemoMode() ? 'Demo account created and signed in' : 'Account created. Verify your email before signing in.', 'success');
      location.href = isDemoMode() ? 'dashboard.html' : 'login.html';
    } catch (err) { formAlert(err.message); }
  });
}

export function initForgotPasswordPage() {
  const form = qs('#reset-form');
  if (!form) return;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const emailValue = qs('#email').value.trim();
    const err = checkEmail(emailValue);
    if (err) { formAlert(err); return; }
    try {
      const result = await AuthService.requestPasswordReset(emailValue);
      formAlert(result.message, 'success');
    } catch (error) { formAlert(error.message); }
  });
}

export async function initProfilePage(user) {
  const org = user.organizationId ? await DataService.getById('organizations', user.organizationId) : null;
  qs('#page-body').innerHTML = `
    <div class="page-header"><div><h1>My Profile</h1><p>Account details and recent sign-in activity</p></div></div>
    <div class="grid grid-2">
      <div class="card">
        <div class="card-header"><h3>Account Information</h3><span class="badge badge-info">${escapeHtml(ROLE_LABELS[user.role] || user.role)}</span></div>
        <form id="profile-form" novalidate>
          <div class="form-group"><label for="displayName">Full name</label><input id="displayName" name="displayName" value="${escapeHtml(user.displayName || '')}" required></div>
          <div class="form-group"><label for="email">Email</label><input id="email" value="${escapeHtml(user.email)}" disabled></div>
          <div class="form-row">
            <div class="form-group"><label for="cnic">CNIC</label><input id="cnic" name="cnic" value="${escapeHtml(user.cnic || '')}" placeholder="35201-1234567-1"></div>
            <div class="form-group"><label for="phone">Phone</label><input id="phone" name="phone" value="${escapeHtml(user.phone || '')}"></div>
          </div>
          <div id="profile-alert"></div>
          <button class="btn btn-primary" type="submit">Save Changes</button>
        </form>
      </div>
      <div class="card">
        <div class="card-header"><h3>Organization</h3></div>
        ${org ? `<dl class="detail-grid">
          <div class="detail-item"><dt>Company</dt><dd>${escapeHtml(org.name)}</dd></div>
          <div class="detail-item"><dt>NTN</dt><dd>${escapeHtml(org.ntn)}</dd></div>
          <div class="detail-item"><dt>Type</dt><dd>${escapeHtml(org.type)}</dd></div>
          <div class="detail-item"><dt>City</dt><dd>${escapeHtml(org.city)}</dd></div>
          <div class="detail-item"><dt>Email</dt><dd>${escapeHtml(org.contactEmail)}</dd></div>
          <div class="detail-item"><dt>Phone</dt><dd>${escapeHtml(org.contactPhone)}</dd></div>
        </dl>` : '<p class="text-muted">No organization assigned.</p>'}
        <hr>
        <p class="text-muted">Last sign-in: ${dateTime(user.lastLoginAt)}<br>Application: ${escapeHtml(APP_CONFIG.name)} v${escapeHtml(APP_CONFIG.version)}</p>
      </div>
    </div>`;
  qs('#profile-form')?.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.target).entries());
    const cErr = data.cnic ? checkCnic(data.cnic) : '';
    if (cErr) { qs('#profile-alert').innerHTML = `<div class="alert alert-danger">${escapeHtml(cErr)}</div>`; return; }
    await AuthService.updateProfile(user.id, { displayName: data.displayName, cnic: data.cnic, phone: data.phone });
    showToast('Profile updated', 'success');
    qs('#profile-alert').innerHTML = '<div class="alert alert-success">Saved successfully</div>';
  });
}

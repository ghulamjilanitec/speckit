import { APP_CONFIG } from '../config/app.config.js';
import { DataService, getLiveFirebase, isDemoMode } from './db-service.js';
import { demoStorage } from './demo-data-service.js';
import { email as validateEmail, password as validatePassword } from '../utils/validators.js';

/**
 * AuthService contract implementation.
 * Demo mode: local role simulation for fictional accounts; no password is stored
 * in user records (all seeded demo accounts use APP_CONFIG.demoPassword).
 * Live mode: Firebase Authentication; role/profile recorded in Firestore users.
 */
export const AuthService = {
  async ready() { await DataService.ready(); },
  getCurrentUser() {
    if (isDemoMode()) {
      const raw = demoStorage.getItem(APP_CONFIG.demoSessionKey);
      if (!raw) return null;
      try {
        const session = JSON.parse(raw);
        return { id: session.userId, email: session.email, emailVerified: true };
      } catch (_) { return null; }
    }
    return null; // live mode uses onAuthStateChanged
  },
  async getProfile(authUser) {
    const userId = typeof authUser === 'string' ? authUser : authUser?.uid || authUser?.id;
    if (!userId) return null;
    const user = await DataService.getById('users', userId);
    if (!user || user.accountStatus !== 'active') return null;
    return user;
  },
  onAuthStateChanged(callback) {
    if (isDemoMode()) {
      callback(this.getCurrentUser());
      return () => {};
    }
    return getLiveFirebase().then(({ auth, firestore }) =>
      firestore.onAuthStateChanged(auth, async fbUser => {
        if (!fbUser) return callback(null);
        callback(await this.getProfile(fbUser.uid) || { uid: fbUser.uid, email: fbUser.email, emailVerified: fbUser.emailVerified });
      })
    );
  },
  async login(emailValue, passwordValue) {
    await this.ready();
    if (isDemoMode()) {
      const normalized = String(emailValue || '').trim().toLowerCase();
      const users = await DataService.queryAll('users', []);
      const user = users.find(u => String(u.email).toLowerCase() === normalized);
      if (!user) throw Object.assign(new Error('No account found for that email'), { code: 'AUTH_INVALID_CREDENTIALS' });
      if (user.accountStatus !== 'active') throw Object.assign(new Error('Account is suspended or pending approval'), { code: 'AUTH_SUSPENDED' });
      if (String(passwordValue) !== APP_CONFIG.demoPassword) {
        throw Object.assign(new Error('Incorrect password. Demo password is ' + APP_CONFIG.demoPassword), { code: 'AUTH_INVALID_CREDENTIALS' });
      }
      demoStorage.setItem(APP_CONFIG.demoSessionKey, JSON.stringify({ userId: user.id, email: user.email }));
      await DataService.update('users', user.id, { lastLoginAt: new Date().toISOString() });
      return user;
    }
    const { auth, firestore } = await getLiveFirebase();
    const cred = await firestore.signInWithEmailAndPassword(auth, emailValue, passwordValue);
    const profile = await this.getProfile(cred.user.uid);
    if (!profile) { await firestore.signOut(auth); throw Object.assign(new Error('Account is not active or profile missing'), { code: 'AUTH_SUSPENDED' }); }
    if (!cred.user.emailVerified) throw Object.assign(new Error('Verify your email before signing in'), { code: 'AUTH_UNVERIFIED' });
    return profile;
  },
  async register({ displayName, email: emailValue, password: passwordValue, role, organizationId, organization }) {
    await this.ready();
    if (validateEmail(emailValue)) throw Object.assign(new Error('Enter a valid email address'), { code: 'VALIDATION_FAILED' });
    if (validatePassword(passwordValue)) throw Object.assign(new Error(validatePassword(passwordValue)), { code: 'VALIDATION_FAILED' });
    const users = await DataService.queryAll('users', []);
    if (users.some(u => String(u.email).toLowerCase() === String(emailValue).trim().toLowerCase())) {
      throw Object.assign(new Error('Email already in use'), { code: 'AUTH_EMAIL_IN_USE' });
    }
    if (isDemoMode()) {
      let orgId = organizationId;
      if (organization && organization.name) {
        const org = await DataService.create('organizations', {
          name: organization.name, ntn: organization.ntn, type: organization.type || 'both',
          address: organization.address || '', city: organization.city || '',
          contactEmail: emailValue, contactPhone: organization.contactPhone || '',
          authorizedRepresentatives: [{ name: displayName, cnic: organization.repCnic || '', role: 'Primary Representative', phone: organization.contactPhone || '' }],
          status: 'active'
        });
        orgId = org.id;
      }
      const user = await DataService.create('users', {
        email: emailValue.trim().toLowerCase(), displayName, cnic: '', phone: '',
        role: role || 'importer', organizationId: orgId || '',
        accountStatus: 'active', emailVerified: true, lastLoginAt: new Date().toISOString()
      });
      demoStorage.setItem(APP_CONFIG.demoSessionKey, JSON.stringify({ userId: user.id, email: user.email }));
      return user;
    }
    const { auth, firestore } = await getLiveFirebase();
    const cred = await firestore.createUserWithEmailAndPassword(auth, emailValue, passwordValue);
    await firestore.sendEmailVerification(cred.user);
    await DataService.create('users', {
      id: cred.user.uid, email: emailValue, displayName, cnic: '', phone: '',
      role: role || 'importer', organizationId: organizationId || '',
      accountStatus: 'active', emailVerified: false, lastLoginAt: new Date().toISOString()
    });
    return { id: cred.user.uid, email: emailValue, emailVerified: false };
  },
  async requestPasswordReset(emailValue) {
    await this.ready();
    if (isDemoMode()) return { message: `Demo mode: use ${APP_CONFIG.demoPassword} to sign in as ${emailValue}` };
    const { auth, firestore } = await getLiveFirebase();
    await firestore.sendPasswordResetEmail(auth, emailValue);
    return { message: 'Password reset email sent' };
  },
  async updateProfile(userId, patch) {
    return DataService.update('users', userId, patch);
  },
  async logout() {
    if (isDemoMode()) {
      demoStorage.removeItem(APP_CONFIG.demoSessionKey);
      return;
    }
    const { auth, firestore } = await getLiveFirebase();
    await firestore.signOut(auth);
  },
  async demoSwitchRole(userId) {
    if (!isDemoMode()) throw new Error('Demo role switching is only available in Demo Mode');
    const user = await DataService.getById('users', userId);
    if (!user) throw new Error('Demo user not found');
    demoStorage.setItem(APP_CONFIG.demoSessionKey, JSON.stringify({ userId: user.id, email: user.email }));
    return user;
  }
};

import { DataService } from '../services/db-service.js';
import { canAccessOrg } from '../utils/permissions.js';
import { uid } from '../utils/id.js';

/** Notification dispatch and read-state helpers. */
export const Notifications = {
  async dispatch({ organizationId, userId = '', roleTarget = '', type = 'system_update', title, message, entityType = '', entityId = '' }) {
    return DataService.create('notifications', {
      id: uid('ntf'),
      userId,
      organizationId: organizationId || '',
      roleTarget,
      type,
      title,
      message,
      entityType,
      entityId,
      isRead: false
    });
  },
  async notifyOrg(organizationId, payload) {
    return this.dispatch({ ...payload, organizationId });
  },
  async notifyRole(organizationId, roleTarget, payload) {
    return this.dispatch({ ...payload, organizationId, roleTarget });
  },
  async list(user) {
    const all = await DataService.queryAll('notifications', []);
    return all
      .filter(n => canAccessOrg(user, n.organizationId) && (!n.userId || n.userId === user.id) && (!n.roleTarget || n.roleTarget === user.role))
      .sort((a, b) => (b.createdAt || '') < (a.createdAt || '') ? -1 : 1);
  },
  async markRead(id, user) {
    const n = await DataService.getById('notifications', id);
    if (!n || !canAccessOrg(user, n.organizationId)) return null;
    return DataService.update('notifications', id, { isRead: true });
  },
  async markAllRead(user) {
    const items = await this.list(user);
    for (const n of items.filter(x => !x.isRead)) {
      await DataService.update('notifications', n.id, { isRead: true });
    }
    return items.length;
  }
};

export default Notifications;

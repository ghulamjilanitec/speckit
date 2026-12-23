import { DataService } from './db-service.js';
import { currentActorId } from './demo-data-service.js';

/** Append-only audit logger for sensitive actions. */
export const AuditService = {
  async log({ actor, action, entityType, entityId, summary, before = null, after = null, outcome = 'success', organizationId = '' }) {
    const actorUserId = actor?.id || actor?.uid || currentActorId();
    const record = await DataService.create('auditLogs', {
      actorUserId,
      actorRole: actor?.role || 'system',
      organizationId: organizationId || actor?.organizationId || '',
      action, entityType, entityId, summary,
      before, after, outcome,
      ipContext: 'client',
      timestamp: new Date().toISOString()
    });
    return record;
  },
  async list(filters = []) {
    return DataService.queryAll('auditLogs', filters);
  }
};

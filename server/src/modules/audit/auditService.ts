import { db } from '../../db/database';
import { AuditLogEntity, UserEntity } from '../../db/schema';
import { UserRole } from '../../config/constants';

export const auditService = {
  log(params: {
    actor?: UserEntity | { id: string; name: string; role: UserRole };
    action: string;
    entity: string;
    entityId: string;
    previousValue?: any;
    newValue?: any;
    ipAddress?: string;
  }) {
    const logItem: AuditLogEntity = {
      id: `audit-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      actorId: params.actor?.id || 'SYSTEM',
      actorName: params.actor?.name || 'System Worker',
      actorRole: (params.actor?.role as UserRole) || 'ADMIN',
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      previousValue: params.previousValue,
      newValue: params.newValue,
      ipAddress: params.ipAddress,
      createdAt: new Date().toISOString()
    };
    db.create('auditLogs', logItem);
    return logItem;
  }
};

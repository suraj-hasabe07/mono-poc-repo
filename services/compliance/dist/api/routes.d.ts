/**
 * API Routes for Instance Management
 * Implements endpoints for creating, updating, retrieving instances and audit logs
 */
import { Router } from 'express';
import { InstanceUpdateHandler } from '../services/InstanceUpdateHandler';
import { AuditLogService } from '../services/AuditLogService';
import { NotificationService } from '../services/NotificationService';
export declare function createRoutes(instanceHandler: InstanceUpdateHandler, auditLogService: AuditLogService, notificationService: NotificationService): Router;
//# sourceMappingURL=routes.d.ts.map
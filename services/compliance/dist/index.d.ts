/**
 * POC-6: Compliance, Multi-Currencies, and Notifications
 * Main entry point
 */
import { InstanceUpdateHandler } from './services/InstanceUpdateHandler';
import { AuditLogService } from './services/AuditLogService';
import { NotificationService } from './services/NotificationService';
export * from './models';
export * from './services/AuditLogService';
export * from './services/NotificationService';
export * from './services/InstanceUpdateHandler';
export * from './components/NotificationCenter';
export * from './components/PriceDisplay';
declare const auditLogService: AuditLogService;
declare const notificationService: NotificationService;
declare const instanceHandler: InstanceUpdateHandler;
declare const app: import("express-serve-static-core").Express;
export { app, auditLogService, notificationService, instanceHandler };
//# sourceMappingURL=index.d.ts.map
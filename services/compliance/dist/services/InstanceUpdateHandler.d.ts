/**
 * Instance Update Handler
 * Handles PUT /instance/{id} requests with audit logging and notifications
 */
import { BusinessObject } from '../models/BusinessObject';
import { AuditLogService } from './AuditLogService';
import { NotificationService } from './NotificationService';
export interface InstanceUpdateRequest {
    id: string;
    updates: Partial<BusinessObject>;
    user_id: string;
}
/**
 * Handles instance updates with audit logging and notifications
 * Steps:
 * 1. Retrieve current instance state
 * 2. Validate updates
 * 3. Create AuditRecord with before/after states
 * 4. Persist AuditRecord to Audit Log
 * 5. Apply updates to instance
 * 6. Persist updated instance
 * 7. Generate notification
 * 8. Return updated instance
 */
export declare class InstanceUpdateHandler {
    private instances;
    private auditLogService;
    private notificationService;
    constructor(auditLogService: AuditLogService, notificationService: NotificationService);
    /**
     * Creates a new instance
     */
    createInstance(instance: BusinessObject): Promise<BusinessObject>;
    /**
     * Updates an existing instance with audit logging
     */
    updateInstance(request: InstanceUpdateRequest): Promise<BusinessObject>;
    /**
     * Retrieves an instance by ID
     */
    getInstance(id: string): Promise<BusinessObject | null>;
    /**
     * Clears all instances (useful for testing)
     */
    clear(): void;
    /**
     * Gets the total count of instances
     */
    getInstanceCount(): number;
}
//# sourceMappingURL=InstanceUpdateHandler.d.ts.map
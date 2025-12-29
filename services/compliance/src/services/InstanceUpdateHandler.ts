/**
 * Instance Update Handler
 * Handles PUT /instance/{id} requests with audit logging and notifications
 */

import { BusinessObject, validateBusinessObject } from '../models/BusinessObject';
import { AuditRecord } from '../models/AuditRecord';
import { AuditLogService } from './AuditLogService';
import { NotificationService } from './NotificationService';
import { v4 as uuidv4 } from 'uuid';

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
export class InstanceUpdateHandler {
  private instances: Map<string, BusinessObject> = new Map();
  private auditLogService: AuditLogService;
  private notificationService: NotificationService;

  constructor(
    auditLogService: AuditLogService,
    notificationService: NotificationService
  ) {
    this.auditLogService = auditLogService;
    this.notificationService = notificationService;
  }

  /**
   * Creates a new instance
   */
  async createInstance(instance: BusinessObject): Promise<BusinessObject> {
    if (!validateBusinessObject(instance)) {
      throw new Error('Invalid BusinessObject structure');
    }

    this.instances.set(instance.id, instance);

    // Create audit record for creation
    await this.auditLogService.createAuditRecord({
      user_id: 'system',
      action_type: 'CREATE',
      object_id: instance.id,
      object_type: 'BusinessObject',
      changes_before: {},
      changes_after: instance,
    });

    // Generate notification
    await this.notificationService.sendNotification({
      event_type: 'OBJECT_CREATED',
      recipient_id: 'system',
      subject: `Business Object Created: ${instance.name}`,
      body: `A new business object "${instance.name}" was created with base price ${instance.base_price} ${instance.base_currency}`,
      audit_record_id: '', // Will be set by the service
      is_read: false,
    });

    return instance;
  }

  /**
   * Updates an existing instance with audit logging
   */
  async updateInstance(request: InstanceUpdateRequest): Promise<BusinessObject> {
    const { id, updates, user_id } = request;

    // Step 1: Retrieve current instance state
    const currentInstance = this.instances.get(id);
    if (!currentInstance) {
      throw new Error(`Instance with id ${id} not found`);
    }

    // Step 2: Validate updates
    const updatedInstance: BusinessObject = {
      ...currentInstance,
      ...updates,
      updated_at: new Date().toISOString(),
    };

    if (!validateBusinessObject(updatedInstance)) {
      throw new Error('Invalid BusinessObject structure after update');
    }

    // Step 3 & 4: Create and persist AuditRecord
    const auditRecord = await this.auditLogService.createAuditRecord({
      user_id,
      action_type: 'UPDATE',
      object_id: id,
      object_type: 'BusinessObject',
      changes_before: currentInstance,
      changes_after: updatedInstance,
    });

    // Step 5 & 6: Apply and persist updates
    this.instances.set(id, updatedInstance);

    // Step 7: Generate notification
    const changedFields = Object.keys(updates).filter(
      key => (currentInstance as any)[key] !== (updatedInstance as any)[key]
    );

    await this.notificationService.sendNotification({
      event_type: 'OBJECT_UPDATED',
      recipient_id: user_id,
      subject: `Business Object Updated: ${updatedInstance.name}`,
      body: `Business object "${updatedInstance.name}" was updated. Changed fields: ${changedFields.join(', ')}`,
      audit_record_id: auditRecord.id,
      is_read: false,
    });

    // Step 8: Return updated instance
    return updatedInstance;
  }

  /**
   * Retrieves an instance by ID
   */
  async getInstance(id: string): Promise<BusinessObject | null> {
    return this.instances.get(id) || null;
  }

  /**
   * Clears all instances (useful for testing)
   */
  clear(): void {
    this.instances.clear();
  }

  /**
   * Gets the total count of instances
   */
  getInstanceCount(): number {
    return this.instances.size;
  }
}

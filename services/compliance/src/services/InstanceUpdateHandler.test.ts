/**
 * InstanceUpdateHandler Tests
 * Property-based tests for instance update functionality with audit logging
 */

import fc from 'fast-check';
import { InstanceUpdateHandler } from './InstanceUpdateHandler';
import { AuditLogService } from './AuditLogService';
import { NotificationService } from './NotificationService';
import { BusinessObject } from '../models/BusinessObject';

// Generators for property-based testing
const currencyCodeArb = fc.constantFrom(
  'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD',
  'CNY', 'INR', 'MXN', 'BRL', 'ZAR', 'SGD', 'HKD', 'SEK',
  'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'HRK'
);

const pricingRuleArb = fc.record({
  type: fc.constantFrom('markup', 'discount'),
  value: fc.integer({ min: 0, max: 100 }),
  description: fc.string({ minLength: 1, maxLength: 50 }),
});

const businessObjectArb = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 50 }),
  base_price: fc.integer({ min: 1, max: 100000 }).map((n: number) => n / 100), // Convert to decimal
  base_currency: currencyCodeArb,
  pricing_rules: fc.array(pricingRuleArb, { maxLength: 5 }),
  created_at: fc.date().map((d: Date) => d.toISOString()),
  updated_at: fc.date().map((d: Date) => d.toISOString()),
});

describe('InstanceUpdateHandler', () => {
  let handler: InstanceUpdateHandler;
  let auditLogService: AuditLogService;
  let notificationService: NotificationService;

  beforeEach(() => {
    auditLogService = new AuditLogService();
    notificationService = new NotificationService();
    handler = new InstanceUpdateHandler(auditLogService, notificationService);
  });

  afterEach(() => {
    handler.clear();
    auditLogService.clear();
    notificationService.clear();
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 2: Update Action Captures Before and After States
   * Validates: Requirements 1.2, 5.2
   */
  it('should capture before and after states in audit record on update', async () => {
    await fc.assert(
      fc.asyncProperty(businessObjectArb, fc.string({ minLength: 1, maxLength: 20 }), async (obj: any, userId: string) => {
        // Create initial instance
        await handler.createInstance(obj);

        // Prepare update with partial changes
        const updates: Partial<BusinessObject> = {
          base_price: obj.base_price + 10,
          name: obj.name + '_updated',
        };

        // Update instance
        await handler.updateInstance({
          id: obj.id,
          updates,
          user_id: userId,
        });

        // Verify audit record was created with before and after states
        const auditTrail = await auditLogService.getAuditTrail(obj.id);
        const updateRecord = auditTrail.find(r => r.action_type === 'UPDATE');

        // Assert that update record exists
        expect(updateRecord).toBeDefined();
        expect(updateRecord!.action_type).toBe('UPDATE');

        // Assert before state contains original values
        expect(updateRecord!.changes_before.base_price).toBe(obj.base_price);
        expect(updateRecord!.changes_before.name).toBe(obj.name);

        // Assert after state contains updated values
        expect(updateRecord!.changes_after.base_price).toBe(updates.base_price);
        expect(updateRecord!.changes_after.name).toBe(updates.name);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 13: Instance Update Captures Before State
   * Validates: Requirements 5.1
   */
  it('should capture the current state before modification', async () => {
    await fc.assert(
      fc.asyncProperty(businessObjectArb, fc.string({ minLength: 1, maxLength: 20 }), async (obj: any, userId: string) => {
        // Create initial instance
        await handler.createInstance(obj);

        // Capture the original state
        const originalInstance = await handler.getInstance(obj.id);
        expect(originalInstance).toBeDefined();

        // Prepare update
        const updates: Partial<BusinessObject> = {
          base_price: obj.base_price + 5,
        };

        // Update instance
        await handler.updateInstance({
          id: obj.id,
          updates,
          user_id: userId,
        });

        // Verify audit record captured the before state
        const auditTrail = await auditLogService.getAuditTrail(obj.id);
        const updateRecord = auditTrail.find(r => r.action_type === 'UPDATE');

        // Assert before state matches original instance
        expect(updateRecord!.changes_before).toEqual(originalInstance);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 14: Failed Update Does Not Create Audit Record
   * Validates: Requirements 5.4
   */
  it('should not create audit record when update fails', async () => {
    await fc.assert(
      fc.asyncProperty(businessObjectArb, fc.string({ minLength: 1, maxLength: 20 }), async (obj: any, userId: string) => {
        // Create initial instance
        await handler.createInstance(obj);

        // Get initial audit record count (should be 1 for CREATE)
        const initialAuditCount = (await auditLogService.getAuditTrail(obj.id)).length;

        // Prepare invalid update (invalid currency code)
        const invalidUpdates: Partial<BusinessObject> = {
          base_currency: 'INVALID_CODE', // Invalid currency code
        };

        // Attempt to update with invalid data
        try {
          await handler.updateInstance({
            id: obj.id,
            updates: invalidUpdates,
            user_id: userId,
          });
        } catch (error) {
          // Expected to fail
        }

        // Verify no new audit record was created
        const finalAuditCount = (await auditLogService.getAuditTrail(obj.id)).length;
        expect(finalAuditCount).toBe(initialAuditCount);

        // Verify instance state was not modified
        const instance = await handler.getInstance(obj.id);
        expect(instance!.base_currency).toBe(obj.base_currency);
      }),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 15: Successful Update Returns Modified Instance
   * Validates: Requirements 5.5
   */
  it('should return modified instance with all updates applied', async () => {
    await fc.assert(
      fc.asyncProperty(businessObjectArb, fc.string({ minLength: 1, maxLength: 20 }), async (obj: any, userId: string) => {
        // Create initial instance
        await handler.createInstance(obj);

        // Prepare update
        const updates: Partial<BusinessObject> = {
          base_price: obj.base_price + 15,
          name: obj.name + '_modified',
        };

        // Update instance
        const result = await handler.updateInstance({
          id: obj.id,
          updates,
          user_id: userId,
        });

        // Assert returned instance contains all updates
        expect(result.base_price).toBe(updates.base_price);
        expect(result.name).toBe(updates.name);

        // Assert other fields remain unchanged
        expect(result.id).toBe(obj.id);
        expect(result.base_currency).toBe(obj.base_currency);

        // Assert updated_at was modified
        expect(result.updated_at).not.toBe(obj.updated_at);
      }),
      { numRuns: 100 }
    );
  });
});

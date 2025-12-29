/**
 * Property-Based Tests for NotificationService
 * Tests notification generation, content, persistence, and multiple notifications
 */

import fc from 'fast-check';
import { NotificationService } from './NotificationService';
import { AuditLogService } from './AuditLogService';
import { Notification, validateNotification } from '../models/Notification';

describe('NotificationService - Property-Based Tests', () => {
  let notificationService: NotificationService;
  let auditLogService: AuditLogService;

  beforeEach(() => {
    notificationService = new NotificationService();
    auditLogService = new AuditLogService();
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 20: Notification Generated for Audit Events
   * Validates: Requirements 7.1
   *
   * For any AuditRecord created, a corresponding Notification should be generated
   */
  it('should generate notification for audit events', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          user_id: fc.string({ minLength: 1 }),
          action_type: fc.constantFrom('CREATE' as const, 'UPDATE' as const, 'DELETE' as const),
          object_id: fc.string({ minLength: 1 }),
          object_type: fc.constant('BusinessObject'),
          changes_before: fc.record({
            base_price: fc.integer({ min: 0, max: 10000 }),
          }),
          changes_after: fc.record({
            base_price: fc.integer({ min: 0, max: 10000 }),
          }),
        }),
        async (auditData: any) => {
          // Create an audit record
          const auditRecord = await auditLogService.createAuditRecord(auditData);

          // Generate notification from audit record
          const notification = await notificationService.sendNotification({
            event_type: `OBJECT_${auditData.action_type}`,
            recipient_id: auditData.user_id,
            subject: `Business Object ${auditData.action_type}`,
            body: `Object ${auditData.object_id} was ${auditData.action_type.toLowerCase()}d`,
            audit_record_id: auditRecord.id,
            is_read: false,
          });

          // Verify notification was created
          expect(notification).toBeDefined();
          expect(notification.id).toBeDefined();
          expect(notification.audit_record_id).toBe(auditRecord.id);
          expect(notification.event_type).toBe(`OBJECT_${auditData.action_type}`);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 21: Notification Contains Required Fields
   * Validates: Requirements 7.2
   *
   * For any Notification, it should contain all required fields: action_type, object_identifier, timestamp, and summary of changes
   */
  it('should contain all required fields in notification', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          event_type: fc.string({ minLength: 1 }),
          recipient_id: fc.string({ minLength: 1 }),
          subject: fc.string({ minLength: 1 }),
          body: fc.string({ minLength: 1 }),
          audit_record_id: fc.string({ minLength: 1 }),
        }),
        async (notificationData: any) => {
          const notification = await notificationService.sendNotification({
            ...notificationData,
            is_read: false,
          });

          // Verify all required fields are present
          expect(validateNotification(notification)).toBe(true);
          expect(notification.id).toBeDefined();
          expect(typeof notification.id).toBe('string');
          expect(notification.timestamp).toBeDefined();
          expect(typeof notification.timestamp).toBe('string');
          expect(notification.event_type).toBe(notificationData.event_type);
          expect(notification.recipient_id).toBe(notificationData.recipient_id);
          expect(notification.subject).toBe(notificationData.subject);
          expect(notification.body).toBe(notificationData.body);
          expect(notification.audit_record_id).toBe(notificationData.audit_record_id);
          expect(notification.is_read).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 22: Multiple Changes Generate Multiple Notifications
   * Validates: Requirements 7.4
   *
   * For any sequence of multiple instance updates, each update should generate an individual Notification
   */
  it('should generate individual notifications for multiple changes', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            event_type: fc.string({ minLength: 1 }),
            recipient_id: fc.string({ minLength: 1 }),
            subject: fc.string({ minLength: 1 }),
            body: fc.string({ minLength: 1 }),
            audit_record_id: fc.string({ minLength: 1 }),
          }),
          { minLength: 1, maxLength: 10 }
        ),
        async (notificationDataArray: any) => {
          // Send multiple notifications
          const sentNotifications: Notification[] = [];
          for (const notifData of notificationDataArray) {
            const notification = await notificationService.sendNotification({
              ...notifData,
              is_read: false,
            });
            sentNotifications.push(notification);
          }

          // Verify each notification was created
          expect(sentNotifications.length).toBe(notificationDataArray.length);

          // Verify all notifications are unique
          const notificationIds = sentNotifications.map(n => n.id);
          const uniqueIds = new Set(notificationIds);
          expect(uniqueIds.size).toBe(notificationIds.length);

          // Verify each notification has correct data
          for (let i = 0; i < sentNotifications.length; i++) {
            expect(sentNotifications[i].event_type).toBe(notificationDataArray[i].event_type);
            expect(sentNotifications[i].recipient_id).toBe(notificationDataArray[i].recipient_id);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 23: Notifications Are Persisted
   * Validates: Requirements 7.5
   *
   * For any generated Notification, it should be persisted and retrievable from the notification storage system
   */
  it('should persist notifications and retrieve them', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          recipient_id: fc.string({ minLength: 1 }),
          event_type: fc.string({ minLength: 1 }),
          subject: fc.string({ minLength: 1 }),
          body: fc.string({ minLength: 1 }),
          audit_record_id: fc.string({ minLength: 1 }),
        }),
        async (notificationData: any) => {
          // Send a notification
          const sentNotification = await notificationService.sendNotification({
            ...notificationData,
            is_read: false,
          });

          // Retrieve notifications for the recipient
          const retrievedNotifications = await notificationService.getNotifications(
            notificationData.recipient_id
          );

          // Verify the notification was persisted and retrieved
          expect(retrievedNotifications.length).toBeGreaterThan(0);
          const found = retrievedNotifications.find(n => n.id === sentNotification.id);
          expect(found).toBeDefined();
          expect(found?.event_type).toBe(notificationData.event_type);
          expect(found?.subject).toBe(notificationData.subject);
          expect(found?.body).toBe(notificationData.body);
          expect(found?.audit_record_id).toBe(notificationData.audit_record_id);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Additional property test: Notifications can be marked as read
   */
  it('should mark notifications as read', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          recipient_id: fc.string({ minLength: 1 }),
          event_type: fc.string({ minLength: 1 }),
          subject: fc.string({ minLength: 1 }),
          body: fc.string({ minLength: 1 }),
          audit_record_id: fc.string({ minLength: 1 }),
        }),
        async (notificationData: any) => {
          // Send a notification
          const notification = await notificationService.sendNotification({
            ...notificationData,
            is_read: false,
          });

          // Verify it's initially unread
          expect(notification.is_read).toBe(false);

          // Mark as read
          await notificationService.markAsRead(notification.id);

          // Retrieve and verify it's marked as read
          const retrievedNotifications = await notificationService.getNotifications(
            notificationData.recipient_id
          );
          const updated = retrievedNotifications.find(n => n.id === notification.id);
          expect(updated?.is_read).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Property-Based Tests for AuditLogService
 * Feature: poc-6-compliance-multicurrency-notifications
 */

import fc from 'fast-check';
import { AuditLogService } from './AuditLogService';
import { AuditRecord, ActionType } from '../models/AuditRecord';

describe('AuditLogService - Property 1: Create Action Generates Audit Record', () => {
  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 1: Create Action Generates Audit Record
   * Validates: Requirements 1.1
   *
   * Property 1: Create Action Generates Audit Record
   * For any BusinessObject creation, the system should generate an AuditRecord with action_type "CREATE"
   * and persist it to the Audit Log.
   */
  it('should generate and persist an audit record when created', async () => {
    const actionTypeArbitrary = fc.oneof(
      fc.constant('CREATE' as ActionType),
      fc.constant('UPDATE' as ActionType),
      fc.constant('DELETE' as ActionType)
    );

    const auditRecordInputArbitrary = fc.record({
      user_id: fc.uuid(),
      action_type: actionTypeArbitrary,
      object_id: fc.uuid(),
      object_type: fc.string({ minLength: 1, maxLength: 50 }),
      changes_before: fc.dictionary(fc.string(), fc.string()),
      changes_after: fc.dictionary(fc.string(), fc.string()),
    });

    await fc.assert(
      fc.asyncProperty(auditRecordInputArbitrary, async (recordInput) => {
        const service = new AuditLogService();

        // Create an audit record
        const createdRecord = await service.createAuditRecord(recordInput);

        // Verify the record was created with all fields
        expect(createdRecord).toBeDefined();
        expect(createdRecord.id).toBeDefined();
        expect(typeof createdRecord.id).toBe('string');
        expect(createdRecord.timestamp).toBeDefined();
        expect(typeof createdRecord.timestamp).toBe('string');
        expect(createdRecord.user_id).toBe(recordInput.user_id);
        expect(createdRecord.action_type).toBe(recordInput.action_type);
        expect(createdRecord.object_id).toBe(recordInput.object_id);
        expect(createdRecord.object_type).toBe(recordInput.object_type);
        expect(createdRecord.changes_before).toEqual(recordInput.changes_before);
        expect(createdRecord.changes_after).toEqual(recordInput.changes_after);

        // Verify the record was persisted (can be retrieved)
        const trail = await service.getAuditTrail(recordInput.object_id);
        expect(trail).toHaveLength(1);
        expect(trail[0]).toEqual(createdRecord);
      }),
      { numRuns: 100 }
    );
  });

  it('should generate unique IDs for each audit record', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            user_id: fc.uuid(),
            action_type: fc.constant('CREATE' as ActionType),
            object_id: fc.uuid(),
            object_type: fc.constant('BusinessObject'),
            changes_before: fc.constant({}),
            changes_after: fc.constant({}),
          }),
          { minLength: 2, maxLength: 10 }
        ),
        async (recordInputs) => {
          const service = new AuditLogService();

          const createdRecords = await Promise.all(
            recordInputs.map(input => service.createAuditRecord(input))
          );

          // Verify all IDs are unique
          const ids = createdRecords.map(r => r.id);
          const uniqueIds = new Set(ids);
          expect(uniqueIds.size).toBe(ids.length);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should generate timestamps for each audit record', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          user_id: fc.uuid(),
          action_type: fc.constant('CREATE' as ActionType),
          object_id: fc.uuid(),
          object_type: fc.constant('BusinessObject'),
          changes_before: fc.constant({}),
          changes_after: fc.constant({}),
        }),
        async (recordInput) => {
          const service = new AuditLogService();

          const createdRecord = await service.createAuditRecord(recordInput);

          // Verify timestamp is a valid ISO8601 string
          expect(createdRecord.timestamp).toBeDefined();
          const date = new Date(createdRecord.timestamp);
          expect(date.getTime()).not.toBeNaN();
        }
      ),
      { numRuns: 100 }
    );
  });
});

describe('AuditLogService - Property 4: Audit Log Returns Records in Chronological Order', () => {
  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 4: Audit Log Returns Records in Chronological Order
   * Validates: Requirements 1.5
   *
   * Property 4: Audit Log Returns Records in Chronological Order
   * For any query of the Audit Log, all returned AuditRecords should be ordered by timestamp in ascending order.
   */
  it('should return audit records in chronological order', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(
          fc.record({
            user_id: fc.uuid(),
            action_type: fc.oneof(
              fc.constant('CREATE' as ActionType),
              fc.constant('UPDATE' as ActionType),
              fc.constant('DELETE' as ActionType)
            ),
            object_id: fc.uuid(),
            object_type: fc.string({ minLength: 1, maxLength: 50 }),
            changes_before: fc.dictionary(fc.string(), fc.string()),
            changes_after: fc.dictionary(fc.string(), fc.string()),
          }),
          { minLength: 1, maxLength: 20 }
        ),
        async (recordInputs) => {
          const service = new AuditLogService();

          // Create multiple audit records with slight delays to ensure different timestamps
          const createdRecords: AuditRecord[] = [];
          for (const input of recordInputs) {
            const record = await service.createAuditRecord(input);
            createdRecords.push(record);
            // Small delay to ensure timestamps differ
            await new Promise(resolve => setTimeout(resolve, 1));
          }

          // Query all records
          const queryResults = await service.queryAuditLog({});

          // Verify records are in chronological order
          for (let i = 0; i < queryResults.length - 1; i++) {
            const current = queryResults[i];
            const next = queryResults[i + 1];
            expect(current.timestamp <= next.timestamp).toBe(true);
          }
        }
      ),
      { numRuns: 50 } // Reduced runs due to async delays
    );
  });

  it('should return records in chronological order when filtered by object_id', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.tuple(
          fc.uuid(), // object_id
          fc.array(
            fc.record({
              user_id: fc.uuid(),
              action_type: fc.oneof(
                fc.constant('CREATE' as ActionType),
                fc.constant('UPDATE' as ActionType),
                fc.constant('DELETE' as ActionType)
              ),
              object_type: fc.string({ minLength: 1, maxLength: 50 }),
              changes_before: fc.dictionary(fc.string(), fc.string()),
              changes_after: fc.dictionary(fc.string(), fc.string()),
            }),
            { minLength: 1, maxLength: 10 }
          )
        ),
        async ([objectId, recordInputs]) => {
          const service = new AuditLogService();

          // Create records for the same object
          for (const input of recordInputs) {
            await service.createAuditRecord({
              ...input,
              object_id: objectId,
            });
            await new Promise(resolve => setTimeout(resolve, 1));
          }

          // Query records for this object
          const queryResults = await service.getAuditTrail(objectId);

          // Verify records are in chronological order
          for (let i = 0; i < queryResults.length - 1; i++) {
            const current = queryResults[i];
            const next = queryResults[i + 1];
            expect(current.timestamp <= next.timestamp).toBe(true);
          }
        }
      ),
      { numRuns: 50 }
    );
  });

  it('should return records in chronological order when filtered by action_type', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.oneof(
          fc.constant('CREATE' as ActionType),
          fc.constant('UPDATE' as ActionType),
          fc.constant('DELETE' as ActionType)
        ),
        async (actionType) => {
          const service = new AuditLogService();

          // Create multiple records with the same action type
          const recordInputs = [
            {
              user_id: 'user1',
              action_type: actionType,
              object_id: 'obj1',
              object_type: 'BusinessObject',
              changes_before: {},
              changes_after: {},
            },
            {
              user_id: 'user2',
              action_type: actionType,
              object_id: 'obj2',
              object_type: 'BusinessObject',
              changes_before: {},
              changes_after: {},
            },
            {
              user_id: 'user3',
              action_type: actionType,
              object_id: 'obj3',
              object_type: 'BusinessObject',
              changes_before: {},
              changes_after: {},
            },
          ];

          for (const input of recordInputs) {
            await service.createAuditRecord(input);
            await new Promise(resolve => setTimeout(resolve, 1));
          }

          // Query records by action type
          const queryResults = await service.queryAuditLog({ action_type: actionType });

          // Verify records are in chronological order
          for (let i = 0; i < queryResults.length - 1; i++) {
            const current = queryResults[i];
            const next = queryResults[i + 1];
            expect(current.timestamp <= next.timestamp).toBe(true);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should return empty array when no records match the query', async () => {
    await fc.assert(
      fc.asyncProperty(fc.uuid(), async (nonExistentObjectId) => {
        const service = new AuditLogService();

        // Query for a non-existent object
        const queryResults = await service.getAuditTrail(nonExistentObjectId);

        // Verify empty result
        expect(queryResults).toEqual([]);
      }),
      { numRuns: 100 }
    );
  });
});

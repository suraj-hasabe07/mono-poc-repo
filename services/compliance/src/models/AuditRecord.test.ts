/**
 * Property-Based Tests for AuditRecord Model
 * Feature: poc-6-compliance-multicurrency-notifications, Property 3: AuditRecord Contains All Required Fields
 * Validates: Requirements 2.1, 2.2
 */

import fc from 'fast-check';
import { AuditRecord, ActionType, validateAuditRecord, serializeAuditRecord, deserializeAuditRecord } from './AuditRecord';

describe('AuditRecord Model - Property 3: Contains All Required Fields', () => {
  /**
   * Property 3: AuditRecord Contains All Required Fields
   * For any AuditRecord, it should contain all required fields (id, timestamp, user_id, action_type, 
   * object_id, object_type, changes_before, changes_after) with appropriate data types.
   * 
   * Validates: Requirements 2.1, 2.2
   */
  it('should validate that all required fields are present with correct types', () => {
    const actionTypeArbitrary = fc.oneof(
      fc.constant('CREATE' as ActionType),
      fc.constant('UPDATE' as ActionType),
      fc.constant('DELETE' as ActionType)
    );

    const auditRecordArbitrary = fc.record({
      id: fc.uuid(),
      timestamp: fc.date().map(d => d.toISOString()),
      user_id: fc.uuid(),
      action_type: actionTypeArbitrary,
      object_id: fc.uuid(),
      object_type: fc.string({ minLength: 1, maxLength: 50 }),
      changes_before: fc.dictionary(fc.string(), fc.string()),
      changes_after: fc.dictionary(fc.string(), fc.string())
    });

    fc.assert(
      fc.property(auditRecordArbitrary, (record) => {
        // Verify all required fields exist
        expect(record).toHaveProperty('id');
        expect(record).toHaveProperty('timestamp');
        expect(record).toHaveProperty('user_id');
        expect(record).toHaveProperty('action_type');
        expect(record).toHaveProperty('object_id');
        expect(record).toHaveProperty('object_type');
        expect(record).toHaveProperty('changes_before');
        expect(record).toHaveProperty('changes_after');

        // Verify field types
        expect(typeof record.id).toBe('string');
        expect(typeof record.timestamp).toBe('string');
        expect(typeof record.user_id).toBe('string');
        expect(typeof record.action_type).toBe('string');
        expect(typeof record.object_id).toBe('string');
        expect(typeof record.object_type).toBe('string');
        expect(typeof record.changes_before).toBe('object');
        expect(typeof record.changes_after).toBe('object');

        // Verify action_type is one of the valid values
        expect(['CREATE', 'UPDATE', 'DELETE']).toContain(record.action_type);

        // Verify the record passes validation
        expect(validateAuditRecord(record)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should reject records missing required fields', () => {
    const incompleteRecords = [
      { timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // missing id
      { id: 'id1', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // missing timestamp
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // missing user_id
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // missing action_type
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_type: 'Type', changes_before: {}, changes_after: {} }, // missing object_id
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', changes_before: {}, changes_after: {} }, // missing object_type
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_after: {} }, // missing changes_before
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {} } // missing changes_after
    ];

    incompleteRecords.forEach((record) => {
      expect(validateAuditRecord(record)).toBe(false);
    });
  });

  it('should reject records with incorrect field types', () => {
    const invalidRecords = [
      { id: 123, timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // id not string
      { id: 'id1', timestamp: 123, user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // timestamp not string
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 123, action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // user_id not string
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'INVALID', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: {} }, // invalid action_type
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 123, object_type: 'Type', changes_before: {}, changes_after: {} }, // object_id not string
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 123, changes_before: {}, changes_after: {} }, // object_type not string
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: 'not-object', changes_after: {} }, // changes_before not object
      { id: 'id1', timestamp: '2024-01-01T00:00:00Z', user_id: 'user1', action_type: 'CREATE', object_id: 'obj1', object_type: 'Type', changes_before: {}, changes_after: 'not-object' } // changes_after not object
    ];

    invalidRecords.forEach((record) => {
      expect(validateAuditRecord(record)).toBe(false);
    });
  });
});


describe('AuditRecord Model - Property 5: Serialization Round Trip', () => {
  /**
   * Feature: poc-6-compliance-multicurrency-notifications, Property 5: AuditRecord Serialization Round Trip
   * Validates: Requirements 2.3, 2.4
   * 
   * Property 5: AuditRecord Serialization Round Trip
   * For any AuditRecord, serializing it to JSON and then deserializing should produce an equivalent 
   * record with all fields preserved, including complex objects in changes_before and changes_after.
   */
  it('should preserve all fields when serializing and deserializing', () => {
    const actionTypeArbitrary = fc.oneof(
      fc.constant('CREATE' as ActionType),
      fc.constant('UPDATE' as ActionType),
      fc.constant('DELETE' as ActionType)
    );

    const auditRecordArbitrary = fc.record({
      id: fc.uuid(),
      timestamp: fc.date().map(d => d.toISOString()),
      user_id: fc.uuid(),
      action_type: actionTypeArbitrary,
      object_id: fc.uuid(),
      object_type: fc.string({ minLength: 1, maxLength: 50 }),
      changes_before: fc.dictionary(fc.string(), fc.oneof(
        fc.string(),
        fc.integer(),
        fc.boolean(),
        fc.constant(null)
      )),
      changes_after: fc.dictionary(fc.string(), fc.oneof(
        fc.string(),
        fc.integer(),
        fc.boolean(),
        fc.constant(null)
      ))
    });

    fc.assert(
      fc.property(auditRecordArbitrary, (originalRecord) => {
        // Serialize to JSON
        const json = serializeAuditRecord(originalRecord as AuditRecord);
        
        // Deserialize back
        const deserializedRecord = deserializeAuditRecord(json);
        
        // Verify all fields are preserved
        expect(deserializedRecord.id).toBe(originalRecord.id);
        expect(deserializedRecord.timestamp).toBe(originalRecord.timestamp);
        expect(deserializedRecord.user_id).toBe(originalRecord.user_id);
        expect(deserializedRecord.action_type).toBe(originalRecord.action_type);
        expect(deserializedRecord.object_id).toBe(originalRecord.object_id);
        expect(deserializedRecord.object_type).toBe(originalRecord.object_type);
        expect(deserializedRecord.changes_before).toEqual(originalRecord.changes_before);
        expect(deserializedRecord.changes_after).toEqual(originalRecord.changes_after);
        
        // Verify the deserialized record is equivalent to the original
        expect(deserializedRecord).toEqual(originalRecord);
      }),
      { numRuns: 100 }
    );
  });

  it('should handle complex nested objects in changes_before and changes_after', () => {
    const complexObjectArbitrary = fc.record({
      id: fc.uuid(),
      timestamp: fc.date().map(d => d.toISOString()),
      user_id: fc.uuid(),
      action_type: fc.constant('UPDATE' as ActionType),
      object_id: fc.uuid(),
      object_type: fc.constant('BusinessObject'),
      changes_before: fc.record({
        base_price: fc.integer({ min: 0, max: 1000000 }),
        base_currency: fc.constant('USD'),
        pricing_rules: fc.array(
          fc.record({
            type: fc.oneof(fc.constant('markup'), fc.constant('discount')),
            value: fc.integer({ min: 0, max: 100 }),
            description: fc.string()
          }),
          { maxLength: 5 }
        )
      }),
      changes_after: fc.record({
        base_price: fc.integer({ min: 0, max: 1000000 }),
        base_currency: fc.constant('USD'),
        pricing_rules: fc.array(
          fc.record({
            type: fc.oneof(fc.constant('markup'), fc.constant('discount')),
            value: fc.integer({ min: 0, max: 100 }),
            description: fc.string()
          }),
          { maxLength: 5 }
        )
      })
    });

    fc.assert(
      fc.property(complexObjectArbitrary, (originalRecord) => {
        // Serialize to JSON
        const json = serializeAuditRecord(originalRecord as AuditRecord);
        
        // Deserialize back
        const deserializedRecord = deserializeAuditRecord(json);
        
        // Verify complex objects are preserved
        expect(deserializedRecord.changes_before).toEqual(originalRecord.changes_before);
        expect(deserializedRecord.changes_after).toEqual(originalRecord.changes_after);
        
        // Verify the entire record is equivalent
        expect(deserializedRecord).toEqual(originalRecord);
      }),
      { numRuns: 100 }
    );
  });
});

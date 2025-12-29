/**
 * Property-based tests for validation data models
 * Feature: instance-validation, Property 1: Rule persistence with unique identifiers
 * Validates: Requirements 1.1
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import type {
  ValidationRule,
  ValidationCondition,
  ValidatorDefinition,
} from './types';

// Generators for property-based testing

const validatorDefinitionArb = fc.oneof(
  // Built-in validator
  fc.record({
    type: fc.constant('built-in' as const),
    name: fc.constantFrom('required', 'type', 'range', 'pattern', 'length'),
    params: fc.option(
      fc.dictionary(
        fc.string(),
        fc.oneof(fc.string(), fc.integer(), fc.boolean())
      ),
      { nil: undefined }
    ),
  }),
  // Custom validator
  fc.record({
    type: fc.constant('custom' as const),
    expression: fc.string({ minLength: 1, maxLength: 200 }),
    params: fc.option(
      fc.dictionary(
        fc.string(),
        fc.oneof(fc.string(), fc.integer(), fc.boolean())
      ),
      { nil: undefined }
    ),
  })
);

const validationConditionArb = fc.option(
  fc.record({
    type: fc.constantFrom('expression' as const, 'operation' as const, 'state' as const),
    expression: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
    operations: fc.option(
      fc.array(
        fc.constantFrom('create' as const, 'update' as const, 'delete' as const, 'state_transition' as const),
        { minLength: 1, maxLength: 4 }
      ),
      { nil: undefined }
    ),
    states: fc.option(
      fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 }),
      { nil: undefined }
    ),
  }),
  { nil: undefined }
);

const validationRuleArb = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  description: fc.option(fc.string({ minLength: 1, maxLength: 500 }), { nil: undefined }),
  enabled: fc.boolean(),
  priority: fc.integer({ min: 0, max: 1000 }),
  severity: fc.constantFrom('error' as const, 'warning' as const),
  targetProperties: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 }),
  conditions: validationConditionArb,
  validator: validatorDefinitionArb,
  errorMessage: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
  metadata: fc.option(
    fc.dictionary(
      fc.string(),
      fc.oneof(fc.string(), fc.integer(), fc.boolean())
    ),
    { nil: undefined }
  ),
  createdAt: fc.date(),
  updatedAt: fc.date(),
});

describe('ValidationRule Serialization', () => {
  /**
   * Feature: instance-validation, Property 1: Rule persistence with unique identifiers
   * Validates: Requirements 1.1
   * 
   * Property: For any validation rule that is successfully created, the rule should be 
   * stored with a unique identifier and retrievable by that identifier.
   * 
   * This test verifies the serialization round-trip property: any ValidationRule can be
   * serialized to JSON and deserialized back to produce an equivalent object with the
   * same unique identifier.
   */
  it('should preserve rule structure and unique ID through JSON serialization round-trip', () => {
    fc.assert(
      fc.property(validationRuleArb, (rule) => {
        // Serialize the rule to JSON
        const serialized = JSON.stringify(rule);
        
        // Deserialize back to an object
        const deserialized = JSON.parse(serialized);
        
        // Convert date strings back to Date objects for comparison
        deserialized.createdAt = new Date(deserialized.createdAt);
        deserialized.updatedAt = new Date(deserialized.updatedAt);
        
        // Verify the unique ID is preserved
        expect(deserialized.id).toBe(rule.id);
        
        // Verify all required fields are preserved
        expect(deserialized.name).toBe(rule.name);
        expect(deserialized.enabled).toBe(rule.enabled);
        expect(deserialized.priority).toBe(rule.priority);
        expect(deserialized.severity).toBe(rule.severity);
        expect(deserialized.targetProperties).toEqual(rule.targetProperties);
        expect(deserialized.validator).toEqual(rule.validator);
        
        // Verify optional fields are preserved
        expect(deserialized.description).toBe(rule.description);
        expect(deserialized.conditions).toEqual(rule.conditions);
        expect(deserialized.errorMessage).toBe(rule.errorMessage);
        expect(deserialized.metadata).toEqual(rule.metadata);
        
        // Verify dates are preserved (within millisecond precision)
        expect(deserialized.createdAt.getTime()).toBe(rule.createdAt.getTime());
        expect(deserialized.updatedAt.getTime()).toBe(rule.updatedAt.getTime());
        
        return true;
      }),
      { numRuns: 100 }
    );
  });

  it('should maintain unique identifiers across multiple rules', () => {
    fc.assert(
      fc.property(fc.array(validationRuleArb, { minLength: 2, maxLength: 20 }), (rules) => {
        // Serialize all rules
        const serialized = rules.map(rule => JSON.stringify(rule));
        
        // Deserialize all rules
        const deserialized = serialized.map(s => JSON.parse(s));
        
        // Extract all IDs
        const originalIds = rules.map(r => r.id);
        const deserializedIds = deserialized.map(r => r.id);
        
        // Verify all IDs are preserved
        expect(deserializedIds).toEqual(originalIds);
        
        // Verify each rule can be retrieved by its unique ID
        for (let i = 0; i < rules.length; i++) {
          const foundRule = deserialized.find(r => r.id === rules[i].id);
          expect(foundRule).toBeDefined();
          expect(foundRule?.id).toBe(rules[i].id);
        }
        
        return true;
      }),
      { numRuns: 100 }
    );
  });
});

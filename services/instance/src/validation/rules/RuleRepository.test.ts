/**
 * Property-based tests for Rule Repository
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { InMemoryRuleRepository } from './RuleRepository';
import { ValidationRule } from '../types';

describe('RuleRepository Property Tests', () => {
  let repository: InMemoryRuleRepository;

  beforeEach(() => {
    repository = new InMemoryRuleRepository();
  });

  /**
   * Generator for valid validation rules (without id, createdAt, updatedAt)
   */
  const validRuleGenerator = fc.record({
    name: fc.string({ minLength: 1, maxLength: 100 }),
    description: fc.option(fc.string({ maxLength: 500 })),
    enabled: fc.boolean(),
    priority: fc.integer({ min: 0, max: 1000 }),
    severity: fc.constantFrom('error' as const, 'warning' as const),
    targetProperties: fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 }),
    conditions: fc.option(
      fc.record({
        type: fc.constantFrom('expression' as const, 'operation' as const, 'state' as const),
        expression: fc.option(fc.string()),
        operations: fc.option(fc.array(fc.constantFrom('create' as const, 'update' as const, 'delete' as const, 'state_transition' as const))),
        states: fc.option(fc.array(fc.string())),
      })
    ),
    validator: fc.oneof(
      fc.record({
        type: fc.constant('built-in' as const),
        name: fc.constantFrom('required', 'type', 'range', 'pattern', 'length'),
        params: fc.option(fc.dictionary(fc.string(), fc.anything())),
      }),
      fc.record({
        type: fc.constant('custom' as const),
        expression: fc.string({ minLength: 1 }),
        params: fc.option(fc.dictionary(fc.string(), fc.anything())),
      })
    ),
    errorMessage: fc.option(fc.string({ maxLength: 200 })),
    metadata: fc.option(fc.dictionary(fc.string(), fc.anything())),
  });

  /**
   * Property 1: Rule persistence with unique identifiers
   * Feature: instance-validation, Property 1: Rule persistence with unique identifiers
   * Validates: Requirements 1.1
   * 
   * For any validation rule that is successfully created, the rule should be stored 
   * with a unique identifier and retrievable by that identifier.
   */
  it('Property 1: created rules have unique identifiers and are retrievable', async () => {
    await fc.assert(
      fc.asyncProperty(validRuleGenerator, async (ruleData) => {
        // Create the rule
        const createdRule = await repository.create(ruleData);

        // Verify it has an ID
        expect(createdRule.id).toBeDefined();
        expect(typeof createdRule.id).toBe('string');
        expect(createdRule.id.length).toBeGreaterThan(0);

        // Verify it's retrievable by that ID
        const retrievedRule = await repository.findById(createdRule.id);
        expect(retrievedRule).not.toBeNull();
        expect(retrievedRule?.id).toBe(createdRule.id);
        expect(retrievedRule?.name).toBe(createdRule.name);
        expect(retrievedRule?.enabled).toBe(createdRule.enabled);
        expect(retrievedRule?.priority).toBe(createdRule.priority);
        expect(retrievedRule?.severity).toBe(createdRule.severity);
      }),
      { numRuns: 100 }
    );
  });

  it('Property 1: multiple created rules have unique identifiers', async () => {
    await fc.assert(
      fc.asyncProperty(fc.array(validRuleGenerator, { minLength: 2, maxLength: 10 }), async (rulesData) => {
        // Create all rules
        const createdRules = await Promise.all(
          rulesData.map(ruleData => repository.create(ruleData))
        );

        // Verify all IDs are unique
        const ids = createdRules.map(rule => rule.id);
        const uniqueIds = new Set(ids);
        expect(uniqueIds.size).toBe(ids.length);

        // Verify all are retrievable
        for (const createdRule of createdRules) {
          const retrieved = await repository.findById(createdRule.id);
          expect(retrieved).not.toBeNull();
          expect(retrieved?.id).toBe(createdRule.id);
        }
      }),
      { numRuns: 100 }
    );
  });

  it('Property 1: rule updates preserve the original ID', async () => {
    await fc.assert(
      fc.asyncProperty(
        validRuleGenerator,
        fc.record({
          name: fc.option(fc.string({ minLength: 1, maxLength: 100 })),
          enabled: fc.option(fc.boolean()),
          priority: fc.option(fc.integer({ min: 0, max: 1000 })),
        }),
        async (ruleData, updates) => {
          // Create a rule
          const created = await repository.create(ruleData);
          const originalId = created.id;

          // Update the rule
          const updated = await repository.update(originalId, updates);

          // Verify ID is preserved
          expect(updated.id).toBe(originalId);

          // Verify it's still retrievable by the same ID
          const retrieved = await repository.findById(originalId);
          expect(retrieved).not.toBeNull();
          expect(retrieved?.id).toBe(originalId);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Property 22: Rule status query accuracy
   * Feature: instance-validation, Property 22: Rule status query accuracy
   * Validates: Requirements 6.4
   * 
   * For any query for validation rules, the returned rules should reflect 
   * their current enabled/disabled status.
   */
  it('Property 22: queried rules reflect current enabled/disabled status', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(validRuleGenerator, { minLength: 5, maxLength: 20 }),
        async (rulesData) => {
          // Clear repository
          await repository.clear();

          // Create all rules
          const createdRules = await Promise.all(
            rulesData.map(ruleData => repository.create(ruleData))
          );

          // Query all rules
          const allRules = await repository.findAll();
          
          // Verify each rule's status matches what was created
          for (const created of createdRules) {
            const found = allRules.find(r => r.id === created.id);
            expect(found).toBeDefined();
            expect(found?.enabled).toBe(created.enabled);
          }

          // Now toggle some statuses
          const rulesToToggle = createdRules.slice(0, Math.floor(createdRules.length / 2));
          for (const rule of rulesToToggle) {
            await repository.setStatus(rule.id, !rule.enabled);
          }

          // Query again and verify statuses are updated
          const updatedRules = await repository.findAll();
          for (const rule of rulesToToggle) {
            const found = updatedRules.find(r => r.id === rule.id);
            expect(found).toBeDefined();
            expect(found?.enabled).toBe(!rule.enabled);
          }

          // Verify untoggled rules still have original status
          const unchangedRules = createdRules.slice(Math.floor(createdRules.length / 2));
          for (const rule of unchangedRules) {
            const found = updatedRules.find(r => r.id === rule.id);
            expect(found).toBeDefined();
            expect(found?.enabled).toBe(rule.enabled);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 22: filtered queries by enabled status return correct rules', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(validRuleGenerator, { minLength: 10, maxLength: 30 }),
        async (rulesData) => {
          // Clear repository
          await repository.clear();

          // Create rules with mixed enabled/disabled status
          const createdRules = await Promise.all(
            rulesData.map(ruleData => repository.create(ruleData))
          );

          // Query for enabled rules only
          const enabledRules = await repository.findAll({ enabled: true });
          
          // Verify all returned rules are enabled
          for (const rule of enabledRules) {
            expect(rule.enabled).toBe(true);
          }

          // Verify we got all enabled rules
          const expectedEnabledCount = createdRules.filter(r => r.enabled).length;
          expect(enabledRules.length).toBe(expectedEnabledCount);

          // Query for disabled rules only
          const disabledRules = await repository.findAll({ enabled: false });
          
          // Verify all returned rules are disabled
          for (const rule of disabledRules) {
            expect(rule.enabled).toBe(false);
          }

          // Verify we got all disabled rules
          const expectedDisabledCount = createdRules.filter(r => !r.enabled).length;
          expect(disabledRules.length).toBe(expectedDisabledCount);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('Property 22: individual rule queries reflect current status', async () => {
    await fc.assert(
      fc.asyncProperty(
        validRuleGenerator,
        fc.array(fc.boolean(), { minLength: 1, maxLength: 5 }),
        async (ruleData, statusChanges) => {
          // Clear repository
          await repository.clear();

          // Create a rule
          const created = await repository.create(ruleData);
          let currentStatus = created.enabled;

          // Apply a series of status changes
          for (const newStatus of statusChanges) {
            await repository.setStatus(created.id, newStatus);
            currentStatus = newStatus;

            // Query the rule and verify status
            const retrieved = await repository.findById(created.id);
            expect(retrieved).not.toBeNull();
            expect(retrieved?.enabled).toBe(currentStatus);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

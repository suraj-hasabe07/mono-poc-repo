/**
 * Property-based tests for dependency ordering and null handling
 * Tests Properties 24 and 25
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { ValidationEngine } from './ValidationEngine';
import { InMemoryRuleRepository } from '../rules/RuleRepository';
import { ValidatorRegistry } from '../validators/ValidatorRegistry';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';
import {
  ValidationRule,
  ValidationContext,
  ValidatorDefinition,
} from '../types';

describe('ValidationEngine - Dependency Ordering and Null Handling', () => {
  let repository: InMemoryRuleRepository;
  let registry: ValidatorRegistry;
  let engine: ValidationEngine;

  beforeEach(() => {
    repository = new InMemoryRuleRepository();
    registry = createDefaultRegistry();
    engine = new ValidationEngine(repository, registry);
  });

  /**
   * Property 24: Dependency-ordered execution
   * Feature: instance-validation, Property 24: For any set of validation rules with 
   * dependencies between them, the rules should execute in dependency order 
   * (dependencies before dependents).
   * Validates: Requirements 7.2
   */
  describe('Property 24: Dependency-ordered execution', () => {
    it('should execute rules in dependency order', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 2, max: 5 }), // number of rules
          async (numRules) => {
            // Clear repository
            await repository.clear();

            // Create rules where later rules depend on earlier rules' properties
            // Each rule validates a unique property to avoid conflicts
            const createdRules: ValidationRule[] = [];
            const instance: Record<string, unknown> = {};

            for (let i = 0; i < numRules; i++) {
              const targetProperty = `prop_${i}`;
              const dependsOn: string[] = [];

              // Make this rule depend on properties validated by previous rules
              if (i > 0) {
                // Depend on the previous rule's target property
                dependsOn.push(`prop_${i - 1}`);
              }

              // Set a valid value for this property
              instance[targetProperty] = `value-${i}`;

              const validator: ValidatorDefinition = {
                type: 'built-in',
                name: 'required',
                params: {},
                dependsOn,
              };

              const rule = await repository.create({
                name: `rule_${i}`,
                enabled: true,
                priority: numRules - i, // Reverse priority to test dependency ordering overrides priority
                severity: 'error',
                targetProperties: [targetProperty],
                validator,
              });
              createdRules.push(rule);
            }

            // Create a validation context
            const context: ValidationContext = {
              operation: 'create',
              instance,
            };

            // Execute validation
            const result = await engine.validate(context);

            // Verify that rules were executed in dependency order
            // For each rule, all its dependencies should have been executed before it
            const executionOrder = result.executedRules;
            const ruleMap = new Map(createdRules.map(r => [r.id, r]));

            for (let i = 0; i < executionOrder.length; i++) {
              const ruleId = executionOrder[i];
              const rule = ruleMap.get(ruleId)!;
              const dependsOn = rule.validator.dependsOn || [];

              // Find rules that validate the properties this rule depends on
              for (const depProperty of dependsOn) {
                const depRules = createdRules.filter(r =>
                  r.targetProperties.includes(depProperty)
                );

                for (const depRule of depRules) {
                  const depIndex = executionOrder.indexOf(depRule.id);
                  // Dependency should have been executed before this rule
                  expect(depIndex).toBeLessThan(i);
                }
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle complex dependency chains', async () => {
      // Clear repository
      await repository.clear();

      // Create a chain: A -> B -> C (C depends on B, B depends on A)
      const ruleA = await repository.create({
        name: 'rule-a',
        enabled: true,
        priority: 100, // High priority, but should execute first due to dependencies
        severity: 'error',
        targetProperties: ['propA'],
        validator: {
          type: 'built-in',
          name: 'required',
          params: {},
        },
      });

      const ruleB = await repository.create({
        name: 'rule-b',
        enabled: true,
        priority: 50, // Medium priority
        severity: 'error',
        targetProperties: ['propB'],
        validator: {
          type: 'built-in',
          name: 'required',
          params: {},
          dependsOn: ['propA'], // Depends on A
        },
      });

      const ruleC = await repository.create({
        name: 'rule-c',
        enabled: true,
        priority: 10, // Low priority, but should execute last
        severity: 'error',
        targetProperties: ['propC'],
        validator: {
          type: 'built-in',
          name: 'required',
          params: {},
          dependsOn: ['propB'], // Depends on B
        },
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: {
          propA: 'valueA',
          propB: 'valueB',
          propC: 'valueC',
        },
      };

      const result = await engine.validate(context);

      // Verify execution order: A -> B -> C
      const executionOrder = result.executedRules;
      const indexA = executionOrder.indexOf(ruleA.id);
      const indexB = executionOrder.indexOf(ruleB.id);
      const indexC = executionOrder.indexOf(ruleC.id);

      expect(indexA).toBeLessThan(indexB);
      expect(indexB).toBeLessThan(indexC);
    });
  });

  /**
   * Property 25: Null handling per specification
   * Feature: instance-validation, Property 25: For any validation rule where a dependent 
   * field is missing or null, the validation behavior should follow the rule's 
   * specification for null handling.
   * Validates: Requirements 7.3
   */
  describe('Property 25: Null handling per specification', () => {
    it('should handle null values according to allowNull specification', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.stringMatching(/^[a-zA-Z_][a-zA-Z0-9_]{0,19}$/), // property name
          fc.boolean(), // allowNull setting
          fc.constantFrom(null, undefined), // null or undefined value
          async (propertyName, allowNull, nullValue) => {
            // Clear repository
            await repository.clear();

            // Create a rule with allowNull specification
            await repository.create({
              name: 'null-handling-rule',
              enabled: true,
              priority: 0,
              severity: 'error',
              targetProperties: [propertyName],
              validator: {
                type: 'built-in',
                name: 'type',
                params: { type: 'string' },
                allowNull,
              },
            });

            // Create a validation context with null/undefined value
            const context: ValidationContext = {
              operation: 'create',
              instance: { [propertyName]: nullValue },
            };

            // Execute validation
            const result = await engine.validate(context);

            if (allowNull) {
              // If null is allowed, validation should pass
              expect(result.valid).toBe(true);
              expect(result.errors.length).toBe(0);
            } else {
              // If null is not allowed, validation should fail
              expect(result.valid).toBe(false);
              expect(result.errors.length).toBe(1);
              expect(result.errors[0].code).toBe('NULL_VALUE');
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should skip validation when allowNull is true and value is null', async () => {
      // Clear repository
      await repository.clear();

      // Create a rule that would normally fail, but allows null
      await repository.create({
        name: 'null-allowed-rule',
        enabled: true,
        priority: 0,
        severity: 'error',
        targetProperties: ['testProp'],
        validator: {
          type: 'built-in',
          name: 'range',
          params: { min: 10, max: 20 }, // Would fail for null
          allowNull: true,
        },
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { testProp: null },
      };

      const result = await engine.validate(context);

      // Should pass because null is allowed
      expect(result.valid).toBe(true);
      expect(result.errors.length).toBe(0);
    });

    it('should fail validation when allowNull is false and value is null', async () => {
      // Clear repository
      await repository.clear();

      // Create a rule that does not allow null
      await repository.create({
        name: 'null-not-allowed-rule',
        enabled: true,
        priority: 0,
        severity: 'error',
        targetProperties: ['testProp'],
        validator: {
          type: 'built-in',
          name: 'type',
          params: { type: 'string' },
          allowNull: false,
        },
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { testProp: null },
      };

      const result = await engine.validate(context);

      // Should fail because null is not allowed
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBe(1);
      expect(result.errors[0].code).toBe('NULL_VALUE');
      expect(result.errors[0].message).toContain('cannot be null or undefined');
    });

    it('should default to not allowing null when allowNull is not specified', async () => {
      // Clear repository
      await repository.clear();

      // Create a rule without allowNull specification (should default to false)
      await repository.create({
        name: 'default-null-handling-rule',
        enabled: true,
        priority: 0,
        severity: 'error',
        targetProperties: ['testProp'],
        validator: {
          type: 'built-in',
          name: 'type',
          params: { type: 'string' },
          // allowNull not specified
        },
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { testProp: null },
      };

      const result = await engine.validate(context);

      // Should fail because allowNull defaults to false
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBe(1);
      expect(result.errors[0].code).toBe('NULL_VALUE');
    });
  });
});

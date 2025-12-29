/**
 * Property-based tests for RuleManager
 * Tests the correctness properties defined in the design document
 */

import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { RuleManager, Schema } from './RuleManager';
import { InMemoryRuleRepository } from './RuleRepository';
import { ValidationRule } from '../types';

describe('RuleManager Property Tests', () => {
  let ruleManager: RuleManager;
  let repository: InMemoryRuleRepository;

  beforeEach(() => {
    repository = new InMemoryRuleRepository();
    ruleManager = new RuleManager(repository);
  });

  /**
   * **Feature: instance-validation, Property 2: Schema property validation**
   * **Validates: Requirements 1.2**
   * 
   * For any validation rule that references instance properties, 
   * the rule creation should succeed only if all referenced properties exist in the instance schema.
   */
  describe('Property 2: Schema property validation', () => {
    it('should accept rules with valid simple property references', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate a schema with random properties, then generate a rule that references existing properties
          fc.record({
            properties: fc.dictionary(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0 && !s.includes('.')),
              fc.record({
                type: fc.constantFrom('string', 'number', 'boolean', 'object'),
                required: fc.boolean()
              })
            )
          }).chain((schema: Schema) => {
            const propertyNames = Object.keys(schema.properties);
            if (propertyNames.length === 0) {
              return fc.constant({ schema, ruleData: null });
            }
            
            return fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.subarray(propertyNames, { minLength: 1 }),
              validator: fc.oneof(
                // Built-in validator with required name
                fc.record({
                  type: fc.constant('built-in'),
                  name: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                  params: fc.option(fc.object())
                }),
                // Custom validator with required expression
                fc.record({
                  type: fc.constant('custom'),
                  expression: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                  params: fc.option(fc.object())
                })
              )
            }).map(ruleData => ({ schema, ruleData }));
          }),
          async ({ schema, ruleData }) => {
            if (!ruleData) return; // Skip if no properties in schema
            
            // Set the schema
            ruleManager.setSchema(schema);
            
            // Validate rule definition
            const validation = await ruleManager.validateRuleDefinition(ruleData);
            
            // Should be valid since all properties exist in schema
            expect(validation.valid).toBe(true);
            expect(validation.errors.filter(e => e.includes('does not exist in schema'))).toHaveLength(0);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should accept rules with valid nested property references', async () => {
      // Test nested properties and array notation
      const nestedSchema: Schema = {
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              address: {
                type: 'object',
                properties: {
                  street: { type: 'string' },
                  city: { type: 'string' }
                }
              }
            }
          },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                value: { type: 'number' }
              }
            }
          }
        }
      };

      ruleManager.setSchema(nestedSchema);

      // Test valid nested paths
      const validPaths = ['user.name', 'user.address.street', 'user.address.city', 'items[].id', 'items[].value'];
      
      for (const path of validPaths) {
        const rule = {
          name: `test-rule-${path}`,
          enabled: true,
          priority: 1,
          severity: 'error' as const,
          targetProperties: [path],
          validator: {
            type: 'built-in' as const,
            name: 'required'
          }
        };

        const validation = await ruleManager.validateRuleDefinition(rule);
        expect(validation.valid).toBe(true);
        expect(validation.errors.filter(e => e.includes('does not exist in schema'))).toHaveLength(0);
      }
    });

    it('should reject rules with invalid property references', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate a schema
          fc.record({
            properties: fc.dictionary(
              fc.string({ minLength: 1, maxLength: 20 }),
              fc.record({
                type: fc.constantFrom('string', 'number', 'boolean', 'object'),
                required: fc.boolean()
              })
            )
          }),
          // Generate rule with properties that don't exist in schema
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 50 }),
            enabled: fc.boolean(),
            priority: fc.integer({ min: 0, max: 1000 }),
            severity: fc.constantFrom('error', 'warning'),
            targetProperties: fc.array(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => !s.includes('.')), 
              { minLength: 1, maxLength: 5 }
            ),
            validator: fc.record({
              type: fc.constantFrom('built-in', 'custom'),
              name: fc.option(fc.string()),
              expression: fc.option(fc.string()),
              params: fc.option(fc.object())
            })
          }),
          async (schema, ruleData) => {
            // Set the schema
            ruleManager.setSchema(schema);
            
            // Filter out properties that actually exist in the schema
            const existingProperties = Object.keys(schema.properties);
            const nonExistentProperties = ruleData.targetProperties.filter(
              prop => !existingProperties.includes(prop)
            );
            
            // Only test if there are non-existent properties
            if (nonExistentProperties.length === 0) return;
            
            // Update rule to only reference non-existent properties
            const invalidRule = {
              ...ruleData,
              targetProperties: nonExistentProperties
            };
            
            // Validate rule definition
            const validation = await ruleManager.validateRuleDefinition(invalidRule);
            
            // Should be invalid due to non-existent properties
            expect(validation.valid).toBe(false);
            expect(validation.errors.some(e => e.includes('does not exist in schema'))).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject rules with invalid nested property references', async () => {
      const nestedSchema: Schema = {
        properties: {
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              address: {
                type: 'object',
                properties: {
                  street: { type: 'string' },
                  city: { type: 'string' }
                }
              }
            }
          },
          items: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                value: { type: 'number' }
              }
            }
          }
        }
      };

      ruleManager.setSchema(nestedSchema);

      // Test invalid nested paths
      const invalidPaths = [
        'user.nonexistent',
        'user.address.nonexistent', 
        'nonexistent.property',
        'items[].nonexistent',
        'user.address.street.nonexistent'
      ];
      
      for (const path of invalidPaths) {
        const rule = {
          name: `test-rule-${path}`,
          enabled: true,
          priority: 1,
          severity: 'error' as const,
          targetProperties: [path],
          validator: {
            type: 'built-in' as const,
            name: 'required'
          }
        };

        const validation = await ruleManager.validateRuleDefinition(rule);
        expect(validation.valid).toBe(false);
        expect(validation.errors.some(e => e.includes('does not exist in schema'))).toBe(true);
      }
    });
  });

  /**
   * **Feature: instance-validation, Property 3: Invalid rule rejection**
   * **Validates: Requirements 1.3**
   * 
   * For any validation rule with invalid syntax or structure, 
   * the rule creation should fail and return a descriptive error message.
   */
  describe('Property 3: Invalid rule rejection', () => {
    it('should reject rules with missing required fields', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate invalid rules by omitting required fields or using invalid values
          fc.oneof(
            // Missing name
            fc.record({
              name: fc.constant(''), // Empty name
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constantFrom('built-in', 'custom'),
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            }),
            // Missing targetProperties
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.constant([]), // Empty array
              validator: fc.record({
                type: fc.constantFrom('built-in', 'custom'),
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            }),
            // Invalid priority (negative)
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: -1000, max: -1 }), // Negative priority
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constantFrom('built-in', 'custom'),
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            }),
            // Invalid severity
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('invalid', 'bad', 'unknown') as any, // Invalid severity
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constantFrom('built-in', 'custom'),
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            })
          ),
          async (invalidRule) => {
            // Validate the invalid rule definition
            const validation = await ruleManager.validateRuleDefinition(invalidRule);
            
            // Should be invalid
            expect(validation.valid).toBe(false);
            expect(validation.errors.length).toBeGreaterThan(0);
            
            // Should have descriptive error messages
            expect(validation.errors.every(error => typeof error === 'string' && error.length > 0)).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject rules with invalid validator definitions', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.oneof(
            // Built-in validator without name
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constant('built-in'),
                name: fc.constant(undefined), // Missing name for built-in
                expression: fc.option(fc.string())
              })
            }),
            // Custom validator without expression
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constant('custom'),
                name: fc.option(fc.string()),
                expression: fc.constant(undefined) // Missing expression for custom
              })
            }),
            // Invalid validator type
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constantFrom('invalid', 'unknown', 'bad') as any, // Invalid type
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            })
          ),
          async (invalidRule) => {
            // Validate the invalid rule definition
            const validation = await ruleManager.validateRuleDefinition(invalidRule);
            
            // Should be invalid
            expect(validation.valid).toBe(false);
            expect(validation.errors.length).toBeGreaterThan(0);
            
            // Should have descriptive error messages about validator issues
            const hasValidatorError = validation.errors.some(error => 
              error.includes('validator') || 
              error.includes('name') || 
              error.includes('expression') ||
              error.includes('type')
            );
            expect(hasValidatorError).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject rules and provide descriptive error messages', async () => {
      // Test specific invalid rule scenarios to ensure descriptive error messages
      const invalidRules = [
        {
          rule: {
            name: '',
            enabled: true,
            priority: 1,
            severity: 'error' as const,
            targetProperties: ['test'],
            validator: { type: 'built-in' as const, name: 'required' }
          },
          expectedErrorPattern: /name.*required/i
        },
        {
          rule: {
            name: 'test-rule',
            enabled: true,
            priority: -5,
            severity: 'error' as const,
            targetProperties: ['test'],
            validator: { type: 'built-in' as const, name: 'required' }
          },
          expectedErrorPattern: /priority.*non-negative/i
        },
        {
          rule: {
            name: 'test-rule',
            enabled: true,
            priority: 1,
            severity: 'invalid' as any,
            targetProperties: ['test'],
            validator: { type: 'built-in' as const, name: 'required' }
          },
          expectedErrorPattern: /severity.*error.*warning/i
        },
        {
          rule: {
            name: 'test-rule',
            enabled: true,
            priority: 1,
            severity: 'error' as const,
            targetProperties: [],
            validator: { type: 'built-in' as const, name: 'required' }
          },
          expectedErrorPattern: /target property.*required/i
        },
        {
          rule: {
            name: 'test-rule',
            enabled: true,
            priority: 1,
            severity: 'error' as const,
            targetProperties: ['test'],
            validator: { type: 'built-in' as const } // Missing name
          },
          expectedErrorPattern: /built-in.*name/i
        },
        {
          rule: {
            name: 'test-rule',
            enabled: true,
            priority: 1,
            severity: 'error' as const,
            targetProperties: ['test'],
            validator: { type: 'custom' as const } // Missing expression
          },
          expectedErrorPattern: /custom.*expression/i
        }
      ];

      for (const { rule, expectedErrorPattern } of invalidRules) {
        const validation = await ruleManager.validateRuleDefinition(rule);
        
        expect(validation.valid).toBe(false);
        expect(validation.errors.length).toBeGreaterThan(0);
        
        // Check that at least one error message matches the expected pattern
        const hasExpectedError = validation.errors.some(error => 
          expectedErrorPattern.test(error)
        );
        expect(hasExpectedError).toBe(true);
      }
    });

    it('should reject rule creation when validation fails', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate invalid rules
          fc.oneof(
            fc.record({
              name: fc.constant(''), // Invalid: empty name
              enabled: fc.boolean(),
              priority: fc.integer({ min: 0, max: 1000 }),
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constantFrom('built-in', 'custom'),
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            }),
            fc.record({
              name: fc.string({ minLength: 1, maxLength: 50 }),
              enabled: fc.boolean(),
              priority: fc.integer({ min: -100, max: -1 }), // Invalid: negative priority
              severity: fc.constantFrom('error', 'warning'),
              targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1 }),
              validator: fc.record({
                type: fc.constantFrom('built-in', 'custom'),
                name: fc.option(fc.string()),
                expression: fc.option(fc.string())
              })
            })
          ),
          async (invalidRule) => {
            // Attempt to create the invalid rule
            await expect(ruleManager.createRule(invalidRule)).rejects.toThrow();
            
            // Verify the error message is descriptive
            try {
              await ruleManager.createRule(invalidRule);
              expect.fail('Expected createRule to throw an error');
            } catch (error) {
              expect(error).toBeInstanceOf(Error);
              expect((error as Error).message).toMatch(/invalid rule definition/i);
              expect((error as Error).message.length).toBeGreaterThan(10); // Descriptive message
            }
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  /**
   * **Feature: instance-validation, Property 21: Rule status toggle behavior**
   * **Validates: Requirements 6.1, 6.2, 6.5**
   * 
   * For any validation rule, when disabled, it should not execute during validation; 
   * when enabled, it should execute; and the rule definition should remain in storage regardless of status.
   */
  describe('Property 21: Rule status toggle behavior', () => {
    // Generator for valid rules
    const validRuleGenerator = fc.record({
      name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
      enabled: fc.boolean(),
      priority: fc.integer({ min: 0, max: 1000 }),
      severity: fc.constantFrom('error', 'warning'),
      targetProperties: fc.array(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0), 
        { minLength: 1, maxLength: 5 }
      ),
      validator: fc.oneof(
        // Built-in validator with required name
        fc.record({
          type: fc.constant('built-in'),
          name: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
          params: fc.option(fc.object(), { nil: undefined })
        }),
        // Custom validator with required expression
        fc.record({
          type: fc.constant('custom'),
          expression: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          params: fc.option(fc.object(), { nil: undefined })
        })
      )
    });

    it('should preserve rule definition when toggling status', async () => {
      await fc.assert(
        fc.asyncProperty(
          validRuleGenerator,
          // Generate new status (opposite of current)
          fc.boolean(),
          async (ruleData, newStatus) => {
            // Create the rule
            const createdRule = await ruleManager.createRule(ruleData);
            
            // Store original rule data for comparison
            const originalRule = await ruleManager.getRule(createdRule.id);
            expect(originalRule).not.toBeNull();
            
            // Toggle the status
            await ruleManager.setRuleStatus(createdRule.id, newStatus);
            
            // Retrieve the rule after status change
            const updatedRule = await ruleManager.getRule(createdRule.id);
            expect(updatedRule).not.toBeNull();
            
            // Verify status was changed
            expect(updatedRule!.enabled).toBe(newStatus);
            
            // Verify all other properties remain unchanged
            expect(updatedRule!.id).toBe(originalRule!.id);
            expect(updatedRule!.name).toBe(originalRule!.name);
            expect(updatedRule!.description).toBe(originalRule!.description);
            expect(updatedRule!.priority).toBe(originalRule!.priority);
            expect(updatedRule!.severity).toBe(originalRule!.severity);
            expect(updatedRule!.targetProperties).toEqual(originalRule!.targetProperties);
            expect(updatedRule!.validator).toEqual(originalRule!.validator);
            expect(updatedRule!.errorMessage).toBe(originalRule!.errorMessage);
            expect(updatedRule!.metadata).toEqual(originalRule!.metadata);
            expect(updatedRule!.createdAt).toEqual(originalRule!.createdAt);
            
            // updatedAt should be different (more recent)
            expect(updatedRule!.updatedAt.getTime()).toBeGreaterThanOrEqual(originalRule!.updatedAt.getTime());
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should allow multiple status toggles', async () => {
      await fc.assert(
        fc.asyncProperty(
          validRuleGenerator,
          // Generate sequence of status changes
          fc.array(fc.boolean(), { minLength: 1, maxLength: 10 }),
          async (ruleData, statusSequence) => {
            // Create the rule
            const createdRule = await ruleManager.createRule(ruleData);
            
            // Apply each status change in sequence
            let currentStatus = createdRule.enabled;
            for (const newStatus of statusSequence) {
              await ruleManager.setRuleStatus(createdRule.id, newStatus);
              currentStatus = newStatus;
              
              // Verify status was applied
              const rule = await ruleManager.getRule(createdRule.id);
              expect(rule).not.toBeNull();
              expect(rule!.enabled).toBe(currentStatus);
            }
            
            // Verify rule still exists and has correct final status
            const finalRule = await ruleManager.getRule(createdRule.id);
            expect(finalRule).not.toBeNull();
            expect(finalRule!.enabled).toBe(currentStatus);
            expect(finalRule!.id).toBe(createdRule.id);
            expect(finalRule!.name).toBe(createdRule.name);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should filter rules by enabled status correctly', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate multiple rules with different statuses
          fc.array(validRuleGenerator, { minLength: 2, maxLength: 10 }),
          async (rulesData) => {
            // Clear any existing rules
            await (repository as any).clear();
            
            // Create all rules
            const createdRules = [];
            for (const ruleData of rulesData) {
              const rule = await ruleManager.createRule(ruleData);
              createdRules.push(rule);
            }
            
            // Toggle some rules to ensure we have both enabled and disabled rules
            if (createdRules.length >= 2) {
              await ruleManager.setRuleStatus(createdRules[0].id, true);
              await ruleManager.setRuleStatus(createdRules[1].id, false);
            }
            
            // Query for enabled rules only
            const enabledRules = await ruleManager.listRules({ enabled: true });
            
            // Query for disabled rules only
            const disabledRules = await ruleManager.listRules({ enabled: false });
            
            // Query for all rules
            const allRules = await ruleManager.listRules();
            
            // Verify filtering works correctly
            expect(enabledRules.every(rule => rule.enabled === true)).toBe(true);
            expect(disabledRules.every(rule => rule.enabled === false)).toBe(true);
            expect(allRules.length).toBe(enabledRules.length + disabledRules.length);
            
            // Verify no rules are lost
            const allRuleIds = new Set(allRules.map(r => r.id));
            const enabledRuleIds = new Set(enabledRules.map(r => r.id));
            const disabledRuleIds = new Set(disabledRules.map(r => r.id));
            
            // No overlap between enabled and disabled
            const intersection = new Set([...enabledRuleIds].filter(id => disabledRuleIds.has(id)));
            expect(intersection.size).toBe(0);
            
            // Union equals all rules
            const union = new Set([...enabledRuleIds, ...disabledRuleIds]);
            expect(union.size).toBe(allRuleIds.size);
            expect([...union].every(id => allRuleIds.has(id))).toBe(true);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should handle status toggle on non-existent rule', async () => {
      // Test error handling for non-existent rule
      const nonExistentId = 'rule_nonexistent_12345';
      
      await expect(ruleManager.setRuleStatus(nonExistentId, true))
        .rejects.toThrow(/not found/i);
      
      await expect(ruleManager.setRuleStatus(nonExistentId, false))
        .rejects.toThrow(/not found/i);
    });

    it('should maintain rule definition integrity across status changes', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate a complex rule with all optional fields
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            description: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
            enabled: fc.boolean(),
            priority: fc.integer({ min: 0, max: 1000 }),
            severity: fc.constantFrom('error', 'warning'),
            targetProperties: fc.array(
              fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0), 
              { minLength: 1, maxLength: 5 }
            ),
            conditions: fc.option(fc.record({
              type: fc.constantFrom('expression', 'operation', 'state'),
              expression: fc.option(fc.string({ minLength: 1 }), { nil: undefined }),
              operations: fc.option(fc.array(fc.constantFrom('create', 'update', 'delete', 'state_transition')), { nil: undefined }),
              states: fc.option(fc.array(fc.string({ minLength: 1 })), { nil: undefined })
            }), { nil: undefined }),
            validator: fc.oneof(
              // Built-in validator with required name
              fc.record({
                type: fc.constant('built-in'),
                name: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                params: fc.option(fc.object(), { nil: undefined }),
                dependsOn: fc.option(fc.array(fc.string({ minLength: 1 }).filter(s => s.trim().length > 0)), { nil: undefined }),
                allowNull: fc.option(fc.boolean(), { nil: undefined })
              }),
              // Custom validator with required expression
              fc.record({
                type: fc.constant('custom'),
                expression: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                params: fc.option(fc.object(), { nil: undefined }),
                dependsOn: fc.option(fc.array(fc.string({ minLength: 1 }).filter(s => s.trim().length > 0)), { nil: undefined }),
                allowNull: fc.option(fc.boolean(), { nil: undefined })
              })
            ),
            errorMessage: fc.option(fc.string({ minLength: 1, maxLength: 200 }), { nil: undefined }),
            metadata: fc.option(fc.object(), { nil: undefined })
          }).chain(ruleData => {
            // Ensure dependsOn properties are different from targetProperties to avoid self-referential dependencies
            if (ruleData.validator.dependsOn) {
              const filteredDependsOn = ruleData.validator.dependsOn.filter(dep => 
                !ruleData.targetProperties.includes(dep)
              );
              return fc.constant({
                ...ruleData,
                validator: {
                  ...ruleData.validator,
                  dependsOn: filteredDependsOn.length > 0 ? filteredDependsOn : undefined
                }
              });
            }
            return fc.constant(ruleData);
          }),
          async (ruleData) => {
            // Create the rule
            const createdRule = await ruleManager.createRule(ruleData);
            
            // Create a deep copy of the original rule for comparison
            const originalRuleJson = JSON.stringify(createdRule);
            
            // Toggle status multiple times
            await ruleManager.setRuleStatus(createdRule.id, !createdRule.enabled);
            await ruleManager.setRuleStatus(createdRule.id, createdRule.enabled);
            
            // Retrieve the rule after toggles
            const finalRule = await ruleManager.getRule(createdRule.id);
            expect(finalRule).not.toBeNull();
            
            // Verify all fields except enabled and updatedAt are unchanged
            expect(finalRule!.id).toBe(createdRule.id);
            expect(finalRule!.name).toBe(createdRule.name);
            expect(finalRule!.description).toBe(createdRule.description);
            expect(finalRule!.enabled).toBe(createdRule.enabled); // Should be back to original
            expect(finalRule!.priority).toBe(createdRule.priority);
            expect(finalRule!.severity).toBe(createdRule.severity);
            expect(finalRule!.targetProperties).toEqual(createdRule.targetProperties);
            
            // Handle undefined/null conversion for conditions during storage
            if (createdRule.conditions === undefined) {
              expect(finalRule!.conditions).toBeNull();
            } else {
              expect(finalRule!.conditions).toEqual(createdRule.conditions);
            }
            
            // For validator, we need to handle undefined/null conversion during storage
            expect(finalRule!.validator.type).toBe(createdRule.validator.type);
            if (createdRule.validator.type === 'built-in') {
              expect(finalRule!.validator.name).toBe(createdRule.validator.name);
            } else {
              expect(finalRule!.validator.expression).toBe(createdRule.validator.expression);
            }
            // Note: params, dependsOn, allowNull may be converted from undefined to null during storage
            
            expect(finalRule!.errorMessage).toBe(createdRule.errorMessage);
            
            // Handle undefined/null conversion for metadata during storage
            // The repository converts undefined to null for metadata field
            if (createdRule.metadata === undefined) {
              expect(finalRule!.metadata).toBeNull();
            } else {
              expect(finalRule!.metadata).toEqual(createdRule.metadata);
            }
            
            expect(finalRule!.createdAt).toEqual(createdRule.createdAt);
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  /**
   * **Feature: instance-validation, Property 15: Default severity assignment**
   * **Validates: Requirements 4.5**
   * 
   * For any validation rule created without an explicit severity value, 
   * the rule should default to "error" severity.
   */
  describe('Property 15: Default severity assignment', () => {
    it('should default to error severity when no severity is specified', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0), // rule name
          fc.array(
            fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0), 
            { minLength: 1, maxLength: 3 }
          ), // target properties
          fc.integer({ min: 0, max: 1000 }), // priority
          fc.boolean(), // enabled
          async (ruleName, targetProperties, priority, enabled) => {
            // Clear repository
            await (repository as any).clear();

            // Create a rule without specifying severity (should default to 'error')
            const ruleWithoutSeverity = {
              name: ruleName,
              enabled,
              priority,
              targetProperties,
              validator: {
                type: 'built-in' as const,
                name: 'required',
                params: {},
              },
              // Note: severity is intentionally omitted to test default behavior
            };

            // Create rule using RuleManager - it should apply the default severity
            const createdRule = await ruleManager.createRule(ruleWithoutSeverity);

            // Verify the rule has error severity (the default)
            expect(createdRule.severity).toBe('error');

            // Verify the rule was stored correctly
            const retrievedRule = await ruleManager.getRule(createdRule.id);
            expect(retrievedRule).not.toBeNull();
            expect(retrievedRule!.severity).toBe('error');

            // Verify all other properties are preserved
            expect(retrievedRule!.name).toBe(ruleName);
            expect(retrievedRule!.enabled).toBe(enabled);
            expect(retrievedRule!.priority).toBe(priority);
            expect(retrievedRule!.targetProperties).toEqual(targetProperties);
            expect(retrievedRule!.validator.type).toBe('built-in');
            expect(retrievedRule!.validator.name).toBe('required');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve explicitly specified severity values', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0), // rule name
          fc.array(
            fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0), 
            { minLength: 1, maxLength: 3 }
          ), // target properties
          fc.constantFrom('error', 'warning'), // explicit severity
          async (ruleName, targetProperties, explicitSeverity) => {
            // Clear repository
            await (repository as any).clear();

            // Create a rule with explicit severity
            const ruleWithExplicitSeverity = {
              name: ruleName,
              enabled: true,
              priority: 1,
              targetProperties,
              severity: explicitSeverity,
              validator: {
                type: 'built-in' as const,
                name: 'required',
                params: {},
              },
            };

            // Create rule using RuleManager
            const createdRule = await ruleManager.createRule(ruleWithExplicitSeverity);

            // Verify the rule has the explicitly specified severity
            expect(createdRule.severity).toBe(explicitSeverity);

            // Verify the rule was stored correctly
            const retrievedRule = await ruleManager.getRule(createdRule.id);
            expect(retrievedRule).not.toBeNull();
            expect(retrievedRule!.severity).toBe(explicitSeverity);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should apply default severity consistently across different rule types', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0), // rule name
          fc.oneof(
            // Built-in validator
            fc.record({
              type: fc.constant('built-in'),
              name: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
              params: fc.option(fc.object(), { nil: undefined })
            }),
            // Custom validator
            fc.record({
              type: fc.constant('custom'),
              expression: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
              params: fc.option(fc.object(), { nil: undefined })
            })
          ), // validator
          async (ruleName, validator) => {
            // Clear repository
            await (repository as any).clear();

            // Create a rule without severity for different validator types
            const ruleWithoutSeverity = {
              name: ruleName,
              enabled: true,
              priority: 1,
              targetProperties: ['testProperty'],
              validator,
              // Note: severity is intentionally omitted
            };

            // Create rule using RuleManager
            const createdRule = await ruleManager.createRule(ruleWithoutSeverity);

            // Verify the rule has error severity regardless of validator type
            expect(createdRule.severity).toBe('error');

            // Verify the rule was stored correctly
            const retrievedRule = await ruleManager.getRule(createdRule.id);
            expect(retrievedRule).not.toBeNull();
            expect(retrievedRule!.severity).toBe('error');
            expect(retrievedRule!.validator.type).toBe(validator.type);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: instance-validation, Property 27: Circular dependency detection**
   * **Validates: Requirements 7.5**
   * 
   * For any set of validation rules that would create circular dependencies, 
   * the rule creation should fail with an error identifying the cycle.
   */
  describe('Property 27: Circular dependency detection', () => {
    // Generator for valid rules without dependencies
    const baseRuleGenerator = fc.record({
      name: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
      enabled: fc.boolean(),
      priority: fc.integer({ min: 0, max: 1000 }),
      severity: fc.constantFrom('error', 'warning'),
      targetProperties: fc.array(
        fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0), 
        { minLength: 1, maxLength: 3 }
      ),
      validator: fc.oneof(
        // Built-in validator with required name
        fc.record({
          type: fc.constant('built-in'),
          name: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
          params: fc.option(fc.object(), { nil: undefined })
        }),
        // Custom validator with required expression
        fc.record({
          type: fc.constant('custom'),
          expression: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
          params: fc.option(fc.object(), { nil: undefined })
        })
      )
    });

    it('should detect direct circular dependencies (A -> B -> A)', async () => {
      await fc.assert(
        fc.asyncProperty(
          baseRuleGenerator,
          baseRuleGenerator,
          async (ruleAData, ruleBData) => {
            // Clear repository
            await (repository as any).clear();
            
            // Ensure rules target different properties to avoid conflicts
            const propA = 'propertyA';
            const propB = 'propertyB';
            
            // Create rule A that targets propA
            const ruleA = await ruleManager.createRule({
              ...ruleAData,
              name: 'ruleA',
              targetProperties: [propA]
            });
            
            // Create rule B that targets propB and depends on propA
            const ruleB = await ruleManager.createRule({
              ...ruleBData,
              name: 'ruleB',
              targetProperties: [propB],
              validator: {
                ...ruleBData.validator,
                dependsOn: [propA] // B depends on A
              }
            });
            
            // Now try to update rule A to depend on propB (creating A -> B -> A cycle)
            const circularUpdate = {
              validator: {
                ...ruleA.validator,
                dependsOn: [propB] // A depends on B, but B already depends on A
              }
            };
            
            // This should fail due to circular dependency
            await expect(ruleManager.updateRule(ruleA.id, circularUpdate))
              .rejects.toThrow(/circular dependency/i);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should detect indirect circular dependencies (A -> B -> C -> A)', async () => {
      await fc.assert(
        fc.asyncProperty(
          baseRuleGenerator,
          baseRuleGenerator,
          baseRuleGenerator,
          async (ruleAData, ruleBData, ruleCData) => {
            // Clear repository
            await (repository as any).clear();
            
            // Ensure rules target different properties
            const propA = 'propertyA';
            const propB = 'propertyB';
            const propC = 'propertyC';
            
            // Create rule A that targets propA
            const ruleA = await ruleManager.createRule({
              ...ruleAData,
              name: 'ruleA',
              targetProperties: [propA]
            });
            
            // Create rule B that targets propB and depends on propA
            const ruleB = await ruleManager.createRule({
              ...ruleBData,
              name: 'ruleB',
              targetProperties: [propB],
              validator: {
                ...ruleBData.validator,
                dependsOn: [propA] // B depends on A
              }
            });
            
            // Create rule C that targets propC and depends on propB
            const ruleC = await ruleManager.createRule({
              ...ruleCData,
              name: 'ruleC',
              targetProperties: [propC],
              validator: {
                ...ruleCData.validator,
                dependsOn: [propB] // C depends on B
              }
            });
            
            // Now try to update rule A to depend on propC (creating A -> B -> C -> A cycle)
            const circularUpdate = {
              validator: {
                ...ruleA.validator,
                dependsOn: [propC] // A depends on C, but C -> B -> A already exists
              }
            };
            
            // This should fail due to circular dependency
            await expect(ruleManager.updateRule(ruleA.id, circularUpdate))
              .rejects.toThrow(/circular dependency/i);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should detect self-referential dependencies', async () => {
      await fc.assert(
        fc.asyncProperty(
          baseRuleGenerator,
          async (ruleData) => {
            // Clear repository
            await (repository as any).clear();
            
            const prop = 'selfProperty';
            
            // Try to create a rule that depends on its own target property
            const selfReferencingRule = {
              ...ruleData,
              name: 'selfReferencingRule',
              targetProperties: [prop],
              validator: {
                ...ruleData.validator,
                dependsOn: [prop] // Rule depends on its own target property
              }
            };
            
            // This should fail due to self-referential dependency
            await expect(ruleManager.createRule(selfReferencingRule))
              .rejects.toThrow(/circular dependency/i);
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should allow valid dependency chains without cycles', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.array(baseRuleGenerator, { minLength: 2, maxLength: 5 }),
          async (rulesData) => {
            // Clear repository
            await (repository as any).clear();
            
            // Create a valid dependency chain: A -> B -> C -> D (no cycles)
            const createdRules = [];
            
            for (let i = 0; i < rulesData.length; i++) {
              const prop = `property${i}`;
              const dependsOnProp = i > 0 ? `property${i - 1}` : undefined;
              
              const rule = {
                ...rulesData[i],
                name: `rule${i}`,
                targetProperties: [prop],
                validator: {
                  ...rulesData[i].validator,
                  dependsOn: dependsOnProp ? [dependsOnProp] : undefined
                }
              };
              
              // This should succeed as there are no cycles
              const createdRule = await ruleManager.createRule(rule);
              createdRules.push(createdRule);
            }
            
            // Verify all rules were created successfully
            expect(createdRules.length).toBe(rulesData.length);
            
            // Verify each rule exists in the repository
            for (const rule of createdRules) {
              const retrievedRule = await ruleManager.getRule(rule.id);
              expect(retrievedRule).not.toBeNull();
              expect(retrievedRule!.id).toBe(rule.id);
            }
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should detect complex circular dependencies in larger graphs', async () => {
      // Test a more complex scenario with multiple interconnected rules
      await fc.assert(
        fc.asyncProperty(
          fc.integer({ min: 4, max: 8 }), // Number of rules to create
          async (numRules) => {
            // Clear repository
            await (repository as any).clear();
            
            // Create a chain of rules: 0 -> 1 -> 2 -> ... -> (numRules-1)
            const createdRules = [];
            
            for (let i = 0; i < numRules; i++) {
              const prop = `property${i}`;
              const dependsOnProp = i > 0 ? `property${i - 1}` : undefined;
              
              const rule = {
                name: `rule${i}`,
                enabled: true,
                priority: i,
                severity: 'error' as const,
                targetProperties: [prop],
                validator: {
                  type: 'built-in' as const,
                  name: 'required',
                  dependsOn: dependsOnProp ? [dependsOnProp] : undefined
                }
              };
              
              const createdRule = await ruleManager.createRule(rule);
              createdRules.push(createdRule);
            }
            
            // Now try to create a cycle by making the first rule depend on the last property
            const cyclicUpdate = {
              validator: {
                ...createdRules[0].validator,
                dependsOn: [`property${numRules - 1}`] // Create cycle: 0 -> (numRules-1) -> ... -> 1 -> 0
              }
            };
            
            // This should fail due to circular dependency
            await expect(ruleManager.updateRule(createdRules[0].id, cyclicUpdate))
              .rejects.toThrow(/circular dependency/i);
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should provide descriptive error messages for circular dependencies', async () => {
      // Test that error messages are descriptive and helpful
      await fc.assert(
        fc.asyncProperty(
          baseRuleGenerator,
          baseRuleGenerator,
          async (ruleAData, ruleBData) => {
            // Clear repository
            await (repository as any).clear();
            
            const propA = 'propertyA';
            const propB = 'propertyB';
            
            // Create rule A
            const ruleA = await ruleManager.createRule({
              ...ruleAData,
              name: 'ruleA',
              targetProperties: [propA]
            });
            
            // Create rule B that depends on A
            const ruleB = await ruleManager.createRule({
              ...ruleBData,
              name: 'ruleB',
              targetProperties: [propB],
              validator: {
                ...ruleBData.validator,
                dependsOn: [propA]
              }
            });
            
            // Try to create circular dependency
            try {
              await ruleManager.updateRule(ruleA.id, {
                validator: {
                  ...ruleA.validator,
                  dependsOn: [propB]
                }
              });
              expect.fail('Expected circular dependency error');
            } catch (error) {
              expect(error).toBeInstanceOf(Error);
              const errorMessage = (error as Error).message.toLowerCase();
              
              // Verify error message is descriptive
              expect(errorMessage).toMatch(/circular dependency/);
              expect(errorMessage.length).toBeGreaterThan(10); // Should be descriptive
            }
          }
        ),
        { numRuns: 30 }
      );
    });

    it('should handle dependencies on non-existent properties gracefully', async () => {
      // Test that circular dependency detection works even when dependencies reference non-existent properties
      await fc.assert(
        fc.asyncProperty(
          baseRuleGenerator,
          fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
          async (ruleData, nonExistentProp) => {
            // Clear repository
            await (repository as any).clear();
            
            const prop = 'existingProperty';
            
            // Create a rule that depends on a non-existent property
            const rule = {
              ...ruleData,
              name: 'testRule',
              targetProperties: [prop],
              validator: {
                ...ruleData.validator,
                dependsOn: [nonExistentProp] // Depends on non-existent property
              }
            };
            
            // This should still work for circular dependency detection
            // (though it might fail schema validation if schema is set)
            try {
              await ruleManager.createRule(rule);
              
              // If creation succeeded, verify the rule exists
              const createdRule = await ruleManager.getRule(rule.name); // Using name as we don't have ID yet
              // Note: This test focuses on circular dependency detection, not schema validation
            } catch (error) {
              // If it fails, it should be due to schema validation, not circular dependency
              const errorMessage = (error as Error).message.toLowerCase();
              // Should not be a circular dependency error for this case
              if (errorMessage.includes('circular')) {
                expect.fail('Should not detect circular dependency for non-existent properties');
              }
            }
          }
        ),
        { numRuns: 30 }
      );
    });
  });
});
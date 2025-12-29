/**
 * Integration tests for property path resolution in ValidationEngine
 * Tests that the ValidationEngine correctly uses PropertyPathResolver for nested objects and arrays
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ValidationEngine } from './ValidationEngine';
import { InMemoryRuleRepository } from '../rules/RuleRepository';
import { ValidatorRegistry } from '../validators/ValidatorRegistry';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';
import { ValidationRule, ValidationContext } from '../types';

describe('ValidationEngine Property Path Integration', () => {
  let engine: ValidationEngine;
  let ruleRepository: InMemoryRuleRepository;
  let validatorRegistry: ValidatorRegistry;

  beforeEach(() => {
    ruleRepository = new InMemoryRuleRepository();
    validatorRegistry = createDefaultRegistry();
    engine = new ValidationEngine(ruleRepository, validatorRegistry);
  });

  it('should validate nested object properties using dot notation', async () => {
    // Create a rule for nested property
    const rule: ValidationRule = {
      id: 'nested-rule-1',
      name: 'User Name Required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['user.name'],
      validator: {
        type: 'built-in',
        name: 'required',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await ruleRepository.create(rule);

    // Test with valid nested object
    const validContext: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          name: 'John Doe',
          email: 'john@example.com',
        },
      },
    };

    const validResult = await engine.validate(validContext);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toHaveLength(0);

    // Test with missing nested property
    const invalidContext: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          email: 'john@example.com',
          // name is missing
        },
      },
    };

    const invalidResult = await engine.validate(invalidContext);
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors).toHaveLength(1);
    expect(invalidResult.errors[0].propertyPath).toBe('user.name');
  });

  it('should validate array elements using array notation', async () => {
    // Create a rule for array element
    const rule: ValidationRule = {
      id: 'array-rule-1',
      name: 'First Item Name Required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['items[0].name'],
      validator: {
        type: 'built-in',
        name: 'required',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await ruleRepository.create(rule);

    // Test with valid array element
    const validContext: ValidationContext = {
      operation: 'create',
      instance: {
        items: [
          { name: 'Item 1', price: 10.99 },
          { name: 'Item 2', price: 15.99 },
        ],
      },
    };

    const validResult = await engine.validate(validContext);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toHaveLength(0);

    // Test with missing array element property
    const invalidContext: ValidationContext = {
      operation: 'create',
      instance: {
        items: [
          { price: 10.99 }, // name is missing
          { name: 'Item 2', price: 15.99 },
        ],
      },
    };

    const invalidResult = await engine.validate(invalidContext);
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors).toHaveLength(1);
    expect(invalidResult.errors[0].propertyPath).toBe('items[0].name');
  });

  it('should handle complex nested paths with arrays and objects', async () => {
    // Create a rule for deeply nested property
    const rule: ValidationRule = {
      id: 'complex-rule-1',
      name: 'Order Item Name Required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['user.orders[0].items[0].name'],
      validator: {
        type: 'built-in',
        name: 'required',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await ruleRepository.create(rule);

    // Test with valid complex structure
    const validContext: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          name: 'John Doe',
          orders: [
            {
              id: 'order-1',
              items: [
                { name: 'Product A', price: 29.99 },
                { name: 'Product B', price: 19.99 },
              ],
            },
          ],
        },
      },
    };

    const validResult = await engine.validate(validContext);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toHaveLength(0);

    // Test with missing deeply nested property
    const invalidContext: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          name: 'John Doe',
          orders: [
            {
              id: 'order-1',
              items: [
                { price: 29.99 }, // name is missing
                { name: 'Product B', price: 19.99 },
              ],
            },
          ],
        },
      },
    };

    const invalidResult = await engine.validate(invalidContext);
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors).toHaveLength(1);
    expect(invalidResult.errors[0].propertyPath).toBe('user.orders[0].items[0].name');
  });

  it('should provide accurate error paths for non-existent nested properties', async () => {
    const rule: ValidationRule = {
      id: 'nonexistent-rule-1',
      name: 'Deep Property Required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['user.profile.settings.theme'],
      validator: {
        type: 'built-in',
        name: 'required',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await ruleRepository.create(rule);

    // Test with partially missing path
    const context: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          name: 'John Doe',
          // profile is missing entirely
        },
      },
    };

    const result = await engine.validate(context);
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    // The error path should reflect where the resolution stopped
    expect(result.errors[0].propertyPath).toBe('user.profile');
  });

  it('should handle array index out of bounds gracefully', async () => {
    const rule: ValidationRule = {
      id: 'outofbounds-rule-1',
      name: 'Third Item Required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['items[2].name'],
      validator: {
        type: 'built-in',
        name: 'required',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await ruleRepository.create(rule);

    // Test with array that doesn't have enough elements
    const context: ValidationContext = {
      operation: 'create',
      instance: {
        items: [
          { name: 'Item 1' },
          { name: 'Item 2' },
          // items[2] doesn't exist
        ],
      },
    };

    const result = await engine.validate(context);
    expect(result.valid).toBe(false);
    expect(result.errors).toHaveLength(1);
    expect(result.errors[0].propertyPath).toBe('items[2]');
  });

  it('should validate multiple nested properties in a single rule', async () => {
    const rule: ValidationRule = {
      id: 'multi-nested-rule-1',
      name: 'Multiple Nested Properties',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['user.profile.firstName', 'user.profile.lastName'],
      validator: {
        type: 'built-in',
        name: 'required',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await ruleRepository.create(rule);

    // Test with valid nested properties
    const validContext: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          profile: {
            firstName: 'John',
            lastName: 'Doe',
          },
        },
      },
    };

    const validResult = await engine.validate(validContext);
    expect(validResult.valid).toBe(true);
    expect(validResult.errors).toHaveLength(0);

    // Test with missing nested property
    const invalidContext: ValidationContext = {
      operation: 'create',
      instance: {
        user: {
          profile: {
            firstName: 'John',
            // lastName is missing
          },
        },
      },
    };

    const invalidResult = await engine.validate(invalidContext);
    expect(invalidResult.valid).toBe(false);
    expect(invalidResult.errors).toHaveLength(1);
    // Should validate the first target property and find it valid, then fail on the second
    expect(invalidResult.errors[0].propertyPath).toBe('user.profile.lastName');
  });
});
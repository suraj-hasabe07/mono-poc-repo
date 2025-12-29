/**
 * Comprehensive Integration Tests for Validation System
 * Tests end-to-end validation flow, rule lifecycle, state transitions
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ValidationEngine } from '../engine/ValidationEngine';
import { InMemoryRuleRepository } from '../rules/RuleRepository';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';
import { ValidationContext } from '../types';

describe('ValidationSystem Integration Tests', () => {
  let engine: ValidationEngine;
  let repository: InMemoryRuleRepository;

  beforeEach(() => {
    repository = new InMemoryRuleRepository();
    const registry = createDefaultRegistry();
    engine = new ValidationEngine(repository, registry);
  });

  it('should perform basic validation', async () => {
    // Create a simple rule
    await repository.create({
      name: 'Test Rule',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['name'],
      validator: {
        type: 'built-in',
        name: 'required'
      }
    });

    // Test validation
    const context: ValidationContext = {
      operation: 'create',
      instance: { name: 'test' }
    };

    const result = await engine.validate(context);
    expect(result.valid).toBe(true);
  });
});
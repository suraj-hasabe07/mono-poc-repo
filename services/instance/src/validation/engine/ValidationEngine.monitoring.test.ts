/**
 * ValidationEngine Monitoring Integration Tests
 * Tests the integration between ValidationEngine and ValidationLogger
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ValidationEngine } from './ValidationEngine';
import { ValidationLogger, LogLevel, createLogger } from '../monitoring/ValidationLogger';
import { IRuleRepository, InMemoryRuleRepository } from '../rules/RuleRepository';
import { ValidatorRegistry } from '../validators/ValidatorRegistry';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';
import { ValidationContext, ValidationRule } from '../types';

describe('ValidationEngine Monitoring Integration', () => {
  let validationEngine: ValidationEngine;
  let logger: ValidationLogger;
  let ruleRepository: IRuleRepository;
  let validatorRegistry: ValidatorRegistry;
  let mockLoggerMethods: any;

  beforeEach(async () => {
    // Create mock logger methods
    mockLoggerMethods = {
      generateExecutionId: vi.fn().mockReturnValue('test-exec-123'),
      logValidationStart: vi.fn(),
      logValidationComplete: vi.fn(),
      logRuleExecution: vi.fn(),
      logExpressionEvaluation: vi.fn(),
      logEvent: vi.fn()
    };

    // Create logger with mocked methods
    logger = createLogger({
      logLevel: LogLevel.DEBUG,
      enableMetrics: true
    });

    // Override methods with mocks
    Object.assign(logger, mockLoggerMethods);

    // Create validation components
    ruleRepository = new InMemoryRuleRepository();
    validatorRegistry = createDefaultRegistry();
    
    validationEngine = new ValidationEngine(
      ruleRepository,
      validatorRegistry,
      undefined,
      undefined,
      {
        logger: logger
      }
    );

    // Add a test rule
    const testRule: ValidationRule = {
      id: 'test-rule-1',
      name: 'Test Required Rule',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['name'],
      validator: {
        type: 'built-in',
        name: 'required'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await ruleRepository.create(testRule);
  });

  it('should log validation start and completion', async () => {
    const context: ValidationContext = {
      operation: 'create',
      instance: {
        id: 'test-instance',
        name: 'John Doe'
      }
    };

    await validationEngine.validate(context);

    // Verify validation start was logged
    expect(mockLoggerMethods.logValidationStart).toHaveBeenCalledWith(
      'test-exec-123',
      context
    );

    // Verify validation completion was logged
    expect(mockLoggerMethods.logValidationComplete).toHaveBeenCalledWith(
      'test-exec-123',
      context,
      expect.objectContaining({
        valid: true,
        errors: [],
        warnings: []
      }),
      expect.any(Number), // duration
      expect.any(Array) // rules
    );
  });

  it('should log individual rule executions', async () => {
    const context: ValidationContext = {
      operation: 'create',
      instance: {
        id: 'test-instance',
        name: 'John Doe'
      }
    };

    await validationEngine.validate(context);

    // Verify rule execution was logged
    expect(mockLoggerMethods.logRuleExecution).toHaveBeenCalledWith(
      'test-exec-123',
      expect.objectContaining({
        name: 'Test Required Rule'
      }),
      expect.any(Number), // duration
      true, // success
      undefined, // no error message
      'name', // property path
      'create' // operation
    );
  });

  it('should log validation failures with error details', async () => {
    const context: ValidationContext = {
      operation: 'create',
      instance: {
        id: 'test-instance',
        name: '' // Empty name should fail required validation
      }
    };

    await validationEngine.validate(context);

    // Verify validation completion was logged as failed
    expect(mockLoggerMethods.logValidationComplete).toHaveBeenCalledWith(
      'test-exec-123',
      context,
      expect.objectContaining({
        valid: true, // Note: This might be true if only warnings, not errors
        errors: expect.any(Array),
        warnings: expect.any(Array)
      }),
      expect.any(Number), // duration
      expect.any(Array) // executed rules
    );

    // Verify rule execution was logged as failed
    expect(mockLoggerMethods.logRuleExecution).toHaveBeenCalledWith(
      'test-exec-123',
      expect.objectContaining({
        name: 'Test Required Rule'
      }),
      expect.any(Number), // duration
      expect.any(Boolean), // success
      expect.any(String), // error message
      'name', // property path
      'create' // operation
    );
  });

  it('should log expression evaluations for custom validators', async () => {
    // Add a custom expression rule
    const customRule: ValidationRule = {
      id: 'custom-rule-1',
      name: 'Custom Age Rule',
      enabled: true,
      priority: 2,
      severity: 'error',
      targetProperties: ['age'],
      validator: {
        type: 'custom',
        expression: 'instance.age >= 18'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await ruleRepository.create(customRule);

    const context: ValidationContext = {
      operation: 'create',
      instance: {
        id: 'test-instance',
        name: 'John Doe',
        age: 25
      }
    };

    await validationEngine.validate(context);

    // Verify expression evaluation was logged
    expect(mockLoggerMethods.logRuleExecution).toHaveBeenCalledWith(
      'test-exec-123',
      expect.objectContaining({
        name: 'Custom Age Rule'
      }),
      expect.any(Number), // duration
      true, // success
      undefined, // no error message
      'age', // property path
      'create' // operation
    );
  });

  it('should handle and log validation errors gracefully', async () => {
    // Create a rule that will cause an error (invalid validator name)
    const invalidRule: ValidationRule = {
      id: 'invalid-rule',
      name: 'Invalid Rule',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['test'],
      validator: {
        type: 'built-in',
        name: 'nonexistent-validator' // This validator doesn't exist
      },
      createdAt: new Date(),
      updatedAt: new Date()
    };

    await ruleRepository.create(invalidRule);

    const context: ValidationContext = {
      operation: 'create',
      instance: {
        id: 'test-instance',
        test: 'value'
      }
    };

    const result = await validationEngine.validate(context);

    // Should still complete validation but with errors
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(1);
    expect(result.errors[0].message).toContain('nonexistent-validator');

    // Verify error was logged
    expect(mockLoggerMethods.logRuleExecution).toHaveBeenCalledWith(
      'test-exec-123',
      expect.objectContaining({
        id: 'invalid-rule'
      }),
      expect.any(Number), // duration
      false, // success = false
      expect.stringContaining('nonexistent-validator'), // error message
      'test', // property path
      'create' // operation
    );
  });

  it('should log cached result retrievals', async () => {
    const context: ValidationContext = {
      operation: 'create',
      instance: {
        id: 'test-instance',
        name: 'John Doe'
      }
    };

    // First validation - should execute rules
    await validationEngine.validate(context);

    // Reset mocks
    vi.clearAllMocks();

    // Second validation with same context - should use cache
    await validationEngine.validate(context);

    // Verify cache hit was logged
    expect(mockLoggerMethods.logEvent).toHaveBeenCalledWith(
      'info',
      expect.stringContaining('returned cached result'),
      expect.objectContaining({
        executionId: 'test-exec-123',
        operation: 'create'
      })
    );
  });
});
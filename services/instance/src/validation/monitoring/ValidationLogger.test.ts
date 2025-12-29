/**
 * ValidationLogger Tests
 * Tests for the validation logging and monitoring functionality
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { ValidationLogger, LogLevel, createLogger } from './ValidationLogger';
import { ValidationContext, ValidationResult, ValidationRule } from '../types';

describe('ValidationLogger', () => {
  let logger: ValidationLogger;
  let mockConsole: any;

  beforeEach(() => {
    // Mock console methods
    mockConsole = {
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      debug: vi.fn()
    };
    
    // Create logger with mocked console
    logger = createLogger({
      logLevel: LogLevel.DEBUG, // Set to DEBUG to capture all log messages
      enableConsoleOutput: true,
      enableMetrics: true,
      customLogger: (level, message, metadata) => {
        switch (level) {
          case LogLevel.INFO:
            mockConsole.info(message, metadata);
            break;
          case LogLevel.WARN:
            mockConsole.warn(message, metadata);
            break;
          case LogLevel.ERROR:
            mockConsole.error(message, metadata);
            break;
          case LogLevel.DEBUG:
            mockConsole.debug(message, metadata);
            break;
        }
      }
    });
  });

  describe('Basic Logging', () => {
    it('should generate unique execution IDs', () => {
      const id1 = logger.generateExecutionId();
      const id2 = logger.generateExecutionId();
      
      expect(id1).toMatch(/^exec_\d+_[a-z0-9]+$/);
      expect(id2).toMatch(/^exec_\d+_[a-z0-9]+$/);
      expect(id1).not.toBe(id2);
    });

    it('should log validation start', () => {
      const executionId = 'test-exec-1';
      const context: ValidationContext = {
        operation: 'create',
        instance: { id: 'test-instance', name: 'Test' }
      };

      logger.logValidationStart(executionId, context);

      expect(mockConsole.info).toHaveBeenCalledWith(
        expect.stringContaining('Starting validation execution test-exec-1'),
        expect.objectContaining({
          executionId: 'test-exec-1',
          operation: 'create',
          instanceId: 'test-instance'
        })
      );
    });

    it('should log validation completion with metrics', () => {
      const executionId = 'test-exec-1';
      const context: ValidationContext = {
        operation: 'update',
        instance: { id: 'test-instance' }
      };
      const result: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        executedRules: ['rule1', 'rule2']
      };
      const rules: ValidationRule[] = [
        {
          id: 'rule1',
          name: 'Test Rule 1',
          enabled: true,
          priority: 1,
          severity: 'error',
          targetProperties: ['name'],
          validator: { type: 'built-in', name: 'required' },
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      logger.logValidationComplete(executionId, context, result, 150, rules);

      expect(mockConsole.info).toHaveBeenCalledWith(
        expect.stringContaining('Validation execution test-exec-1 completed in 150ms - SUCCESS'),
        expect.objectContaining({
          executionId: 'test-exec-1',
          operation: 'update',
          duration: 150,
          success: true,
          rulesExecuted: 1
        })
      );
    });

    it('should log rule execution', () => {
      const executionId = 'test-exec-1';
      const rule: ValidationRule = {
        id: 'rule1',
        name: 'Test Rule',
        enabled: true,
        priority: 1,
        severity: 'error',
        targetProperties: ['name'],
        validator: { type: 'built-in', name: 'required' },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      logger.logRuleExecution(executionId, rule, 25, true, undefined, 'name', 'create');

      expect(mockConsole.debug).toHaveBeenCalledWith(
        expect.stringContaining('Rule Test Rule (rule1) executed in 25ms - PASSED'),
        expect.objectContaining({
          executionId: 'test-exec-1',
          ruleId: 'rule1',
          ruleName: 'Test Rule',
          duration: 25,
          success: true
        })
      );
    });

    it('should log expression evaluation', () => {
      const executionId = 'test-exec-1';
      const expression = 'instance.age >= 18';

      logger.logExpressionEvaluation(executionId, 'rule1', expression, 10, true, undefined, 'create');

      expect(mockConsole.debug).toHaveBeenCalledWith(
        expect.stringContaining('Expression evaluation for rule rule1 completed in 10ms - SUCCESS'),
        expect.objectContaining({
          executionId: 'test-exec-1',
          ruleId: 'rule1',
          expression: 'instance.age >= 18',
          duration: 10,
          success: true
        })
      );
    });

    it('should log expression evaluation errors', () => {
      const executionId = 'test-exec-1';
      const expression = 'invalid.expression.syntax';
      const errorMessage = 'Cannot read property of undefined';

      logger.logExpressionEvaluation(executionId, 'rule1', expression, 5, false, errorMessage, 'create');

      expect(mockConsole.error).toHaveBeenCalledWith(
        expect.stringContaining('Expression evaluation for rule rule1 completed in 5ms - FAILED'),
        expect.objectContaining({
          executionId: 'test-exec-1',
          ruleId: 'rule1',
          success: false,
          errorMessage: 'Cannot read property of undefined'
        })
      );
    });
  });

  describe('Metrics Collection', () => {
    it('should collect and return statistics', () => {
      // Simulate some validation executions
      const context: ValidationContext = {
        operation: 'create',
        instance: { id: 'test' }
      };
      const successResult: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        executedRules: ['rule1']
      };
      const failResult: ValidationResult = {
        valid: false,
        errors: [{ ruleId: 'rule1', ruleName: 'Test', propertyPath: 'name', message: 'Required', code: 'REQUIRED', severity: 'error' }],
        warnings: [],
        executedRules: ['rule1']
      };
      const rule: ValidationRule = {
        id: 'rule1',
        name: 'Test Rule',
        enabled: true,
        priority: 1,
        severity: 'error',
        targetProperties: ['name'],
        validator: { type: 'built-in', name: 'required' },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Log successful execution
      logger.logValidationComplete('exec1', context, successResult, 100, [rule]);
      
      // Log failed execution
      logger.logValidationComplete('exec2', context, failResult, 150, [rule]);

      // Log rule executions
      logger.logRuleExecution('exec1', rule, 25, true);
      logger.logRuleExecution('exec2', rule, 30, false, 'Validation failed');

      // Log expression evaluation error
      logger.logExpressionEvaluation('exec2', 'rule1', 'test.expression', 10, false, 'Syntax error');

      const stats = logger.getStatistics();

      expect(stats.totalExecutions).toBe(2);
      expect(stats.successfulExecutions).toBe(1);
      expect(stats.failedExecutions).toBe(1);
      expect(stats.averageExecutionTime).toBe(125); // (100 + 150) / 2
      expect(stats.totalRulesExecuted).toBe(2); // 1 + 1
      expect(stats.ruleExecutionFrequency.get('rule1')).toBe(2);
      expect(stats.expressionEvaluationErrors).toBe(1);
    });

    it('should track rule execution frequency', () => {
      const rule1: ValidationRule = {
        id: 'rule1',
        name: 'Rule 1',
        enabled: true,
        priority: 1,
        severity: 'error',
        targetProperties: ['name'],
        validator: { type: 'built-in', name: 'required' },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      const rule2: ValidationRule = {
        id: 'rule2',
        name: 'Rule 2',
        enabled: true,
        priority: 2,
        severity: 'warning',
        targetProperties: ['email'],
        validator: { type: 'built-in', name: 'pattern' },
        createdAt: new Date(),
        updatedAt: new Date()
      };

      // Execute rule1 three times
      logger.logRuleExecution('exec1', rule1, 10, true);
      logger.logRuleExecution('exec2', rule1, 15, true);
      logger.logRuleExecution('exec3', rule1, 12, false);

      // Execute rule2 once
      logger.logRuleExecution('exec4', rule2, 8, true);

      const frequency = logger.getRuleExecutionFrequency();

      expect(frequency.get('rule1')).toBe(3);
      expect(frequency.get('rule2')).toBe(1);
    });

    it('should limit stored metrics to configured maximums', () => {
      const smallLogger = createLogger({
        maxExecutionMetrics: 2,
        maxRuleMetrics: 2,
        maxExpressionMetrics: 2
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { id: 'test' }
      };
      const result: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        executedRules: []
      };

      // Add more metrics than the limit
      smallLogger.logValidationComplete('exec1', context, result, 100, []);
      smallLogger.logValidationComplete('exec2', context, result, 100, []);
      smallLogger.logValidationComplete('exec3', context, result, 100, []);

      const stats = smallLogger.getStatistics();
      expect(stats.totalExecutions).toBe(2); // Should only keep the last 2
    });
  });

  describe('Log Levels', () => {
    it('should respect log level configuration', () => {
      const warnLogger = createLogger({
        logLevel: LogLevel.WARN,
        customLogger: (level, message, metadata) => {
          switch (level) {
            case LogLevel.INFO:
              mockConsole.info(message, metadata);
              break;
            case LogLevel.WARN:
              mockConsole.warn(message, metadata);
              break;
            case LogLevel.ERROR:
              mockConsole.error(message, metadata);
              break;
            case LogLevel.DEBUG:
              mockConsole.debug(message, metadata);
              break;
          }
        }
      });

      warnLogger.logEvent(LogLevel.DEBUG, 'Debug message');
      warnLogger.logEvent(LogLevel.INFO, 'Info message');
      warnLogger.logEvent(LogLevel.WARN, 'Warning message');
      warnLogger.logEvent(LogLevel.ERROR, 'Error message');

      expect(mockConsole.debug).not.toHaveBeenCalled();
      expect(mockConsole.info).not.toHaveBeenCalled();
      expect(mockConsole.warn).toHaveBeenCalledWith('Warning message', undefined);
      expect(mockConsole.error).toHaveBeenCalledWith('Error message', undefined);
    });
  });

  describe('Utility Methods', () => {
    it('should clear all metrics', () => {
      const context: ValidationContext = {
        operation: 'create',
        instance: { id: 'test' }
      };
      const result: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        executedRules: []
      };

      logger.logValidationComplete('exec1', context, result, 100, []);
      
      let stats = logger.getStatistics();
      expect(stats.totalExecutions).toBe(1);

      logger.clearMetrics();
      
      stats = logger.getStatistics();
      expect(stats.totalExecutions).toBe(0);
      expect(stats.ruleExecutionFrequency.size).toBe(0);
    });

    it('should get recent executions', () => {
      const context: ValidationContext = {
        operation: 'create',
        instance: { id: 'test' }
      };
      const result: ValidationResult = {
        valid: true,
        errors: [],
        warnings: [],
        executedRules: []
      };

      logger.logValidationComplete('exec1', context, result, 100, []);
      logger.logValidationComplete('exec2', context, result, 150, []);

      const recent = logger.getRecentExecutions(1);
      expect(recent).toHaveLength(1);
      expect(recent[0].executionId).toBe('exec2'); // Most recent first
    });

    it('should get recent expression errors', async () => {
      logger.logExpressionEvaluation('exec1', 'rule1', 'valid.expression', 10, true);
      
      // Add small delay to ensure different timestamps
      await new Promise(resolve => setTimeout(resolve, 1));
      logger.logExpressionEvaluation('exec2', 'rule2', 'invalid.expression', 5, false, 'Syntax error');
      
      await new Promise(resolve => setTimeout(resolve, 1));
      logger.logExpressionEvaluation('exec3', 'rule3', 'another.invalid', 8, false, 'Reference error');

      const errors = logger.getRecentExpressionErrors(10);
      expect(errors).toHaveLength(2);
      expect(errors[0].ruleId).toBe('rule3'); // Most recent first
      expect(errors[1].ruleId).toBe('rule2');
    });
  });
});
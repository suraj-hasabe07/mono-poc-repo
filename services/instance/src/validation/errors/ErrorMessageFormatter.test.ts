/**
 * Property-based tests for ErrorMessageFormatter
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ErrorMessageFormatter } from './ErrorMessageFormatter';
import { ValidationRule, ValidationContext } from '../types';

describe('ErrorMessageFormatter Property Tests', () => {
  /**
   * **Feature: instance-validation, Property 5: Custom error message propagation**
   * **Validates: Requirements 1.5**
   * 
   * For any validation rule with a custom error message that fails validation, 
   * the returned error should contain the custom message.
   */
  it('should propagate custom error messages from rules', () => {
    fc.assert(
      fc.property(
        // Generate validation rules with custom error messages
        fc.record({
          id: fc.string({ minLength: 1, maxLength: 50 }),
          name: fc.string({ minLength: 1, maxLength: 100 }),
          enabled: fc.constant(true),
          priority: fc.integer({ min: 0, max: 1000 }),
          severity: fc.constantFrom('error', 'warning'),
          targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 3 }),
          validator: fc.record({
            type: fc.constantFrom('built-in', 'custom'),
            name: fc.option(fc.string({ minLength: 1 })),
            expression: fc.option(fc.string({ minLength: 1 })),
            params: fc.option(fc.dictionary(fc.string(), fc.anything()))
          }),
          errorMessage: fc.string({ minLength: 1, maxLength: 200 }), // Custom error message
          createdAt: fc.date(),
          updatedAt: fc.date()
        }),
        // Generate property path
        fc.string({ minLength: 1, maxLength: 50 }),
        // Generate validation context
        fc.record({
          operation: fc.constantFrom('create', 'update', 'delete', 'state_transition'),
          instance: fc.dictionary(fc.string(), fc.anything()),
          originalInstance: fc.option(fc.dictionary(fc.string(), fc.anything())),
          modifiedProperties: fc.option(fc.array(fc.string())),
          currentState: fc.option(fc.string()),
          targetState: fc.option(fc.string()),
          metadata: fc.option(fc.dictionary(fc.string(), fc.anything()))
        }),
        // Generate default message and variables
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.dictionary(fc.string(), fc.anything()),
        (rule: ValidationRule, propertyPath: string, context: ValidationContext, defaultMessage: string, variables: Record<string, unknown>) => {
          // When a rule has a custom error message
          const formattedMessage = ErrorMessageFormatter.formatMessage(
            rule,
            propertyPath,
            context,
            defaultMessage,
            variables
          );

          // Then the formatted message should contain the custom error message
          // (not the default message, unless the custom message is empty)
          if (rule.errorMessage && rule.errorMessage.trim().length > 0) {
            // The formatted message should be based on the custom message
            // It might be interpolated, but should contain elements from the custom message
            expect(formattedMessage).not.toBe(defaultMessage);
            
            // If the custom message has no template variables, it should be returned as-is
            if (!rule.errorMessage.includes('${')) {
              expect(formattedMessage).toBe(rule.errorMessage);
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: instance-validation, Property 28: Complete error information**
   * **Validates: Requirements 8.1, 8.3, 8.5**
   * 
   * For any validation failure, the error should include the rule identifier, 
   * property path, error description, human-readable message, and machine-readable error code.
   */
  it('should create complete error objects with all required fields', () => {
    fc.assert(
      fc.property(
        // Generate validation rules
        fc.record({
          id: fc.string({ minLength: 1, maxLength: 50 }),
          name: fc.string({ minLength: 1, maxLength: 100 }),
          enabled: fc.constant(true),
          priority: fc.integer({ min: 0, max: 1000 }),
          severity: fc.constantFrom('error', 'warning'),
          targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 3 }),
          validator: fc.record({
            type: fc.constantFrom('built-in', 'custom'),
            name: fc.option(fc.string({ minLength: 1 })),
            expression: fc.option(fc.string({ minLength: 1 })),
            params: fc.option(fc.dictionary(fc.string(), fc.anything()))
          }),
          errorMessage: fc.option(fc.string({ minLength: 1, maxLength: 200 })),
          createdAt: fc.date(),
          updatedAt: fc.date()
        }),
        // Generate property path
        fc.string({ minLength: 1, maxLength: 50 }),
        // Generate validation context
        fc.record({
          operation: fc.constantFrom('create', 'update', 'delete', 'state_transition'),
          instance: fc.dictionary(fc.string(), fc.anything()),
          originalInstance: fc.option(fc.dictionary(fc.string(), fc.anything())),
          modifiedProperties: fc.option(fc.array(fc.string())),
          currentState: fc.option(fc.string()),
          targetState: fc.option(fc.string()),
          metadata: fc.option(fc.dictionary(fc.string(), fc.anything()))
        }),
        // Generate default message and code
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.string({ minLength: 1, maxLength: 50 }),
        fc.dictionary(fc.string(), fc.anything()),
        (rule: ValidationRule, propertyPath: string, context: ValidationContext, defaultMessage: string, code: string, variables: Record<string, unknown>) => {
          // When creating a complete error object
          const error = ErrorMessageFormatter.createCompleteError(
            rule,
            propertyPath,
            context,
            defaultMessage,
            code,
            variables
          );

          // Then all required fields should be present
          expect(error).toHaveProperty('ruleId');
          expect(error).toHaveProperty('ruleName');
          expect(error).toHaveProperty('propertyPath');
          expect(error).toHaveProperty('message');
          expect(error).toHaveProperty('code');
          expect(error).toHaveProperty('severity');

          // And they should have the correct values
          expect(error.ruleId).toBe(rule.id);
          expect(error.ruleName).toBe(rule.name);
          expect(error.propertyPath).toBe(propertyPath);
          expect(error.code).toBe(code);
          expect(error.severity).toBe(rule.severity);
          
          // Message should be non-empty
          expect(error.message).toBeTruthy();
          expect(typeof error.message).toBe('string');
          expect(error.message.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: instance-validation, Property 29: Structured error aggregation**
   * **Validates: Requirements 8.2**
   * 
   * For any validation execution with multiple failures, all errors should be 
   * returned in a consistent structured format.
   */
  it('should maintain consistent error structure across multiple errors', () => {
    fc.assert(
      fc.property(
        // Generate multiple validation rules
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }),
            name: fc.string({ minLength: 1, maxLength: 100 }),
            enabled: fc.constant(true),
            priority: fc.integer({ min: 0, max: 1000 }),
            severity: fc.constantFrom('error', 'warning'),
            targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 3 }),
            validator: fc.record({
              type: fc.constantFrom('built-in', 'custom'),
              name: fc.option(fc.string({ minLength: 1 })),
              expression: fc.option(fc.string({ minLength: 1 })),
              params: fc.option(fc.dictionary(fc.string(), fc.anything()))
            }),
            errorMessage: fc.option(fc.string({ minLength: 1, maxLength: 200 })),
            createdAt: fc.date(),
            updatedAt: fc.date()
          }),
          { minLength: 2, maxLength: 5 }
        ),
        // Generate property paths
        fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 2, maxLength: 5 }),
        // Generate validation context
        fc.record({
          operation: fc.constantFrom('create', 'update', 'delete', 'state_transition'),
          instance: fc.dictionary(fc.string(), fc.anything()),
          originalInstance: fc.option(fc.dictionary(fc.string(), fc.anything())),
          modifiedProperties: fc.option(fc.array(fc.string())),
          currentState: fc.option(fc.string()),
          targetState: fc.option(fc.string()),
          metadata: fc.option(fc.dictionary(fc.string(), fc.anything()))
        }),
        (rules: ValidationRule[], propertyPaths: string[], context: ValidationContext) => {
          // When creating multiple error objects
          const errors = rules.map((rule, index) => {
            const propertyPath = propertyPaths[index % propertyPaths.length];
            return ErrorMessageFormatter.createCompleteError(
              rule,
              propertyPath,
              context,
              'Default message',
              'DEFAULT_CODE'
            );
          });

          // Then all errors should have the same structure
          const firstError = errors[0];
          const expectedKeys = Object.keys(firstError).sort();

          for (const error of errors) {
            // Each error should have the same keys
            const errorKeys = Object.keys(error).sort();
            expect(errorKeys).toEqual(expectedKeys);

            // Each error should have the same types for each field
            expect(typeof error.ruleId).toBe(typeof firstError.ruleId);
            expect(typeof error.ruleName).toBe(typeof firstError.ruleName);
            expect(typeof error.propertyPath).toBe(typeof firstError.propertyPath);
            expect(typeof error.message).toBe(typeof firstError.message);
            expect(typeof error.code).toBe(typeof firstError.code);
            expect(typeof error.severity).toBe(typeof firstError.severity);
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * **Feature: instance-validation, Property 30: Error message template interpolation**
   * **Validates: Requirements 8.4**
   * 
   * For any validation rule with a custom error message template, property values 
   * should be interpolated into the template when generating error messages.
   */
  it('should interpolate property values into error message templates', () => {
    fc.assert(
      fc.property(
        // Generate validation rules with template error messages
        fc.record({
          id: fc.string({ minLength: 1, maxLength: 50 }),
          name: fc.string({ minLength: 1, maxLength: 100 }),
          enabled: fc.constant(true),
          priority: fc.integer({ min: 0, max: 1000 }),
          severity: fc.constantFrom('error', 'warning'),
          targetProperties: fc.array(fc.string({ minLength: 1 }), { minLength: 1, maxLength: 3 }),
          validator: fc.record({
            type: fc.constantFrom('built-in', 'custom'),
            name: fc.option(fc.string({ minLength: 1 })),
            expression: fc.option(fc.string({ minLength: 1 })),
            params: fc.option(fc.dictionary(fc.string(), fc.anything()))
          }),
          // Error message with template variables
          errorMessage: fc.constantFrom(
            'Property ${propertyPath} failed validation',
            'Rule ${ruleName} failed for ${propertyPath}',
            'Value ${value} is invalid for ${propertyPath}',
            'Operation ${operation} failed validation'
          ),
          createdAt: fc.date(),
          updatedAt: fc.date()
        }),
        // Generate property path
        fc.string({ minLength: 1, maxLength: 50 }),
        // Generate validation context with specific values
        fc.record({
          operation: fc.constantFrom('create', 'update', 'delete', 'state_transition'),
          instance: fc.dictionary(fc.string(), fc.oneof(fc.string(), fc.integer(), fc.boolean())),
          originalInstance: fc.option(fc.dictionary(fc.string(), fc.anything())),
          modifiedProperties: fc.option(fc.array(fc.string())),
          currentState: fc.option(fc.string()),
          targetState: fc.option(fc.string()),
          metadata: fc.option(fc.dictionary(fc.string(), fc.anything()))
        }),
        // Generate template variables
        fc.dictionary(fc.string(), fc.oneof(fc.string(), fc.integer(), fc.boolean())),
        (rule: ValidationRule, propertyPath: string, context: ValidationContext, variables: Record<string, unknown>) => {
          // When formatting a message with template variables
          const formattedMessage = ErrorMessageFormatter.formatMessage(
            rule,
            propertyPath,
            context,
            'Default message',
            variables
          );

          // Then template variables should be interpolated
          if (rule.errorMessage && rule.errorMessage.includes('${propertyPath}')) {
            expect(formattedMessage).toContain(propertyPath);
          }
          
          if (rule.errorMessage && rule.errorMessage.includes('${ruleName}')) {
            expect(formattedMessage).toContain(rule.name);
          }
          
          if (rule.errorMessage && rule.errorMessage.includes('${operation}')) {
            expect(formattedMessage).toContain(context.operation);
          }

          // The formatted message should not contain unresolved template variables
          // (unless the variable was not provided)
          const unresolvedVariables = formattedMessage.match(/\$\{[^}]+\}/g);
          if (unresolvedVariables) {
            // Any unresolved variables should be ones that weren't provided
            for (const unresolvedVar of unresolvedVariables) {
              const varName = unresolvedVar.slice(2, -1); // Remove ${ and }
              // This variable should not be in our available variables
              expect(varName).not.toBe('propertyPath');
              expect(varName).not.toBe('ruleName');
              expect(varName).not.toBe('operation');
            }
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
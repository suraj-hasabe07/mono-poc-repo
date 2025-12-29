/**
 * Error Message Formatter
 * Handles error message templating and interpolation
 */

import { ValidationRule, ValidationContext } from '../types';

export interface ErrorMessageTemplate {
  template: string;
  variables: Record<string, unknown>;
}

export class ErrorMessageFormatter {
  /**
   * Formats an error message using template interpolation
   */
  static formatMessage(
    rule: ValidationRule,
    propertyPath: string,
    context: ValidationContext,
    defaultMessage: string,
    variables: Record<string, unknown> = {}
  ): string {
    // Use custom error message from rule if available, otherwise use default
    const template = rule.errorMessage || defaultMessage;
    
    // Build interpolation variables
    const interpolationVars = {
      propertyPath,
      ruleName: rule.name,
      ruleId: rule.id,
      operation: context.operation,
      ...variables,
      // Add instance properties for interpolation
      ...this.extractInstanceVariables(context.instance, propertyPath),
    };

    return this.interpolateTemplate(template, interpolationVars);
  }

  /**
   * Interpolates variables into a template string
   * Supports ${variable} syntax
   */
  private static interpolateTemplate(
    template: string,
    variables: Record<string, unknown>
  ): string {
    return template.replace(/\$\{([^}]+)\}/g, (match, variableName) => {
      const value = variables[variableName];
      if (value === undefined || value === null) {
        return match; // Keep original placeholder if variable not found
      }
      return String(value);
    });
  }

  /**
   * Extracts variables from instance data for template interpolation
   */
  private static extractInstanceVariables(
    instance: Record<string, unknown>,
    propertyPath: string
  ): Record<string, unknown> {
    const variables: Record<string, unknown> = {};
    
    // Add the current property value
    const value = this.getNestedValue(instance, propertyPath);
    variables.value = value;
    
    // Add other instance properties that might be useful for templates
    // Flatten the instance object with dot notation
    this.flattenObject(instance, '', variables);
    
    return variables;
  }

  /**
   * Gets a nested value from an object using dot notation
   */
  private static getNestedValue(obj: Record<string, unknown>, path: string): unknown {
    return path.split('.').reduce((current, key) => {
      if (current && typeof current === 'object') {
        return (current as Record<string, unknown>)[key];
      }
      return undefined;
    }, obj);
  }

  /**
   * Flattens a nested object into dot notation keys
   */
  private static flattenObject(
    obj: Record<string, unknown>,
    prefix: string,
    result: Record<string, unknown>
  ): void {
    for (const [key, value] of Object.entries(obj)) {
      const newKey = prefix ? `${prefix}.${key}` : key;
      
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        // Recursively flatten nested objects
        this.flattenObject(value as Record<string, unknown>, newKey, result);
      } else {
        // Add primitive values and arrays as-is
        result[newKey] = value;
      }
    }
  }

  /**
   * Generates machine-readable error codes for different validator types
   */
  static generateErrorCode(
    validatorType: string,
    validatorName?: string,
    specificError?: string
  ): string {
    const baseCode = validatorType.toUpperCase();
    
    if (validatorName) {
      const nameCode = validatorName.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      if (specificError) {
        const errorCode = specificError.toUpperCase().replace(/[^A-Z0-9]/g, '_');
        return `${baseCode}_${nameCode}_${errorCode}`;
      }
      return `${baseCode}_${nameCode}`;
    }
    
    if (specificError) {
      const errorCode = specificError.toUpperCase().replace(/[^A-Z0-9]/g, '_');
      return `${baseCode}_${errorCode}`;
    }
    
    return baseCode;
  }

  /**
   * Creates a complete error object with all required fields
   */
  static createCompleteError(
    rule: ValidationRule,
    propertyPath: string,
    context: ValidationContext,
    defaultMessage: string,
    code: string,
    variables: Record<string, unknown> = {}
  ): {
    ruleId: string;
    ruleName: string;
    propertyPath: string;
    message: string;
    code: string;
    severity: 'error' | 'warning';
  } {
    const message = this.formatMessage(rule, propertyPath, context, defaultMessage, variables);
    
    return {
      ruleId: rule.id,
      ruleName: rule.name,
      propertyPath,
      message,
      code,
      severity: rule.severity,
    };
  }
}
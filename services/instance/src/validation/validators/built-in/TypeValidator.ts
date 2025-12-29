/**
 * Type Validator
 * Checks primitive types and custom types
 */

import { Validator } from '../Validator';
import { ValidationContext, ValidatorResult } from '../../types';

export class TypeValidator implements Validator {
  name = 'type';
  description = 'Checks primitive types and custom types';

  validate(
    value: unknown,
    params: Record<string, unknown>,
    context: ValidationContext
  ): ValidatorResult {
    const expectedType = params.type as string;

    if (!expectedType) {
      return {
        valid: false,
        message: 'Type parameter is required',
        code: 'TYPE_PARAM_MISSING',
      };
    }

    let isValid = false;
    let actualType = typeof value;

    switch (expectedType) {
      case 'string':
        isValid = typeof value === 'string';
        break;
      case 'number':
        isValid = typeof value === 'number' && !isNaN(value);
        break;
      case 'boolean':
        isValid = typeof value === 'boolean';
        break;
      case 'object':
        isValid = typeof value === 'object' && value !== null && !Array.isArray(value);
        actualType = Array.isArray(value) ? 'array' : actualType;
        break;
      case 'array':
        isValid = Array.isArray(value);
        actualType = Array.isArray(value) ? 'array' : actualType;
        break;
      case 'null':
        isValid = value === null;
        actualType = value === null ? 'null' : actualType;
        break;
      case 'undefined':
        isValid = value === undefined;
        actualType = value === undefined ? 'undefined' : actualType;
        break;
      default:
        // For custom types, check if value has a type property matching expectedType
        if (typeof value === 'object' && value !== null) {
          const obj = value as Record<string, unknown>;
          isValid = obj.type === expectedType || obj.constructor?.name === expectedType;
        }
        break;
    }

    if (!isValid) {
      return {
        valid: false,
        message: `Expected type '${expectedType}' but got '${actualType}'`,
        code: 'TYPE_MISMATCH',
      };
    }

    return { valid: true };
  }
}

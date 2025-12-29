/**
 * Length Validator
 * Checks min/max for strings and arrays
 */

import { Validator } from '../Validator';
import { ValidationContext, ValidatorResult } from '../../types';

export class LengthValidator implements Validator {
  name = 'length';
  description = 'Checks min/max for strings and arrays';

  validate(
    value: unknown,
    params: Record<string, unknown>,
    context: ValidationContext
  ): ValidatorResult {
    let length: number;

    if (typeof value === 'string') {
      length = value.length;
    } else if (Array.isArray(value)) {
      length = value.length;
    } else {
      return {
        valid: false,
        message: 'Value must be a string or array',
        code: 'LENGTH_INVALID_TYPE',
      };
    }

    const min = params.min as number | undefined;
    const max = params.max as number | undefined;

    if (min !== undefined && length < min) {
      return {
        valid: false,
        message: `Length must be at least ${min}`,
        code: 'LENGTH_TOO_SHORT',
      };
    }

    if (max !== undefined && length > max) {
      return {
        valid: false,
        message: `Length must be at most ${max}`,
        code: 'LENGTH_TOO_LONG',
      };
    }

    return { valid: true };
  }
}

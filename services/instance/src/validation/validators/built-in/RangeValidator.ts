/**
 * Range Validator
 * Checks min/max for numbers
 */

import { Validator } from '../Validator';
import { ValidationContext, ValidatorResult } from '../../types';

export class RangeValidator implements Validator {
  name = 'range';
  description = 'Checks min/max for numbers';

  validate(
    value: unknown,
    params: Record<string, unknown>,
    context: ValidationContext
  ): ValidatorResult {
    if (typeof value !== 'number' || isNaN(value)) {
      return {
        valid: false,
        message: 'Value must be a number',
        code: 'RANGE_NOT_NUMBER',
      };
    }

    const min = params.min as number | undefined;
    const max = params.max as number | undefined;

    if (min !== undefined && value < min) {
      return {
        valid: false,
        message: `Value must be at least ${min}`,
        code: 'RANGE_TOO_LOW',
      };
    }

    if (max !== undefined && value > max) {
      return {
        valid: false,
        message: `Value must be at most ${max}`,
        code: 'RANGE_TOO_HIGH',
      };
    }

    return { valid: true };
  }
}

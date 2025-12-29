/**
 * Pattern Validator
 * Regex matching for strings
 */

import { Validator } from '../Validator';
import { ValidationContext, ValidatorResult } from '../../types';

export class PatternValidator implements Validator {
  name = 'pattern';
  description = 'Regex matching for strings';

  validate(
    value: unknown,
    params: Record<string, unknown>,
    context: ValidationContext
  ): ValidatorResult {
    if (typeof value !== 'string') {
      return {
        valid: false,
        message: 'Value must be a string',
        code: 'PATTERN_NOT_STRING',
      };
    }

    const pattern = params.pattern as string | undefined;

    if (!pattern) {
      return {
        valid: false,
        message: 'Pattern parameter is required',
        code: 'PATTERN_PARAM_MISSING',
      };
    }

    let regex: RegExp;
    try {
      regex = new RegExp(pattern);
    } catch (error) {
      return {
        valid: false,
        message: `Invalid regex pattern: ${pattern}`,
        code: 'PATTERN_INVALID',
      };
    }

    const isValid = regex.test(value);

    if (!isValid) {
      return {
        valid: false,
        message: `Value does not match pattern: ${pattern}`,
        code: 'PATTERN_MISMATCH',
      };
    }

    return { valid: true };
  }
}

/**
 * Required Validator
 * Checks that a value is not null or undefined
 */

import { Validator } from '../Validator';
import { ValidationContext, ValidatorResult } from '../../types';

export class RequiredValidator implements Validator {
  name = 'required';
  description = 'Checks that a value is not null or undefined';

  validate(
    value: unknown,
    params: Record<string, unknown>,
    context: ValidationContext
  ): ValidatorResult {
    const isValid = value !== null && value !== undefined;

    if (!isValid) {
      return {
        valid: false,
        message: 'This field is required',
        code: 'REQUIRED',
      };
    }

    return { valid: true };
  }
}

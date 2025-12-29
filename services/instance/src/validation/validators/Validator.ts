/**
 * Validator interface and base types
 */

import { ValidationContext, ValidatorResult } from '../types';

export interface Validator {
  name: string;
  description: string;
  
  /**
   * Executes the validation logic
   */
  validate(
    value: unknown,
    params: Record<string, unknown>,
    context: ValidationContext
  ): ValidatorResult;
}

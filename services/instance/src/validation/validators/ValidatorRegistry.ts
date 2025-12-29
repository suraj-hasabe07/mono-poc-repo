/**
 * Validator Registry
 * Manages registration and retrieval of validators
 */

import { Validator } from './Validator';

export class ValidatorRegistry {
  private validators: Map<string, Validator> = new Map();

  /**
   * Registers a built-in validator
   */
  registerValidator(name: string, validator: Validator): void {
    this.validators.set(name, validator);
  }

  /**
   * Gets a validator by name
   */
  getValidator(name: string): Validator | undefined {
    return this.validators.get(name);
  }

  /**
   * Lists all registered validators
   */
  listValidators(): string[] {
    return Array.from(this.validators.keys());
  }
}

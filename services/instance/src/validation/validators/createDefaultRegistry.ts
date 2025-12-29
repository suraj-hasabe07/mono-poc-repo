/**
 * Factory function to create a ValidatorRegistry with all built-in validators registered
 */

import { ValidatorRegistry } from './ValidatorRegistry';
import {
  RequiredValidator,
  TypeValidator,
  RangeValidator,
  PatternValidator,
  LengthValidator,
} from './built-in';

/**
 * Creates a ValidatorRegistry with all built-in validators pre-registered
 */
export function createDefaultRegistry(): ValidatorRegistry {
  const registry = new ValidatorRegistry();

  // Register all built-in validators
  registry.registerValidator('required', new RequiredValidator());
  registry.registerValidator('type', new TypeValidator());
  registry.registerValidator('range', new RangeValidator());
  registry.registerValidator('pattern', new PatternValidator());
  registry.registerValidator('length', new LengthValidator());

  return registry;
}

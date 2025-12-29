/**
 * Property-based tests for built-in validators
 * Feature: instance-validation, Property 34: Built-in validator parameter application
 * Validates: Requirements 10.2, 10.3
 */

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import {
  RequiredValidator,
  TypeValidator,
  RangeValidator,
  PatternValidator,
  LengthValidator,
} from './index';
import { ValidationContext } from '../../types';

// Helper to create a minimal validation context
function createContext(): ValidationContext {
  return {
    operation: 'create',
    instance: {},
  };
}

describe('Built-in Validators - Property 34: Built-in validator parameter application', () => {
  describe('RequiredValidator', () => {
    it('should reject null and undefined values', () => {
      fc.assert(
        fc.property(fc.constantFrom(null, undefined), (value) => {
          const validator = new RequiredValidator();
          const result = validator.validate(value, {}, createContext());
          
          expect(result.valid).toBe(false);
          expect(result.code).toBe('REQUIRED');
          expect(result.message).toBeDefined();
        }),
        { numRuns: 100 }
      );
    });

    it('should accept any non-null, non-undefined value', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.string(),
            fc.integer(),
            fc.boolean(),
            fc.object(),
            fc.array(fc.anything())
          ),
          (value) => {
            const validator = new RequiredValidator();
            const result = validator.validate(value, {}, createContext());
            
            expect(result.valid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('TypeValidator', () => {
    it('should validate string type correctly', () => {
      fc.assert(
        fc.property(fc.string(), (value) => {
          const validator = new TypeValidator();
          const result = validator.validate(value, { type: 'string' }, createContext());
          
          expect(result.valid).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('should reject non-string values when type is string', () => {
      fc.assert(
        fc.property(
          fc.oneof(fc.integer(), fc.boolean(), fc.object(), fc.array(fc.anything())),
          (value) => {
            const validator = new TypeValidator();
            const result = validator.validate(value, { type: 'string' }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('TYPE_MISMATCH');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate number type correctly', () => {
      fc.assert(
        fc.property(fc.integer(), (value) => {
          const validator = new TypeValidator();
          const result = validator.validate(value, { type: 'number' }, createContext());
          
          expect(result.valid).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('should validate boolean type correctly', () => {
      fc.assert(
        fc.property(fc.boolean(), (value) => {
          const validator = new TypeValidator();
          const result = validator.validate(value, { type: 'boolean' }, createContext());
          
          expect(result.valid).toBe(true);
        }),
        { numRuns: 100 }
      );
    });

    it('should validate array type correctly', () => {
      fc.assert(
        fc.property(fc.array(fc.anything()), (value) => {
          const validator = new TypeValidator();
          const result = validator.validate(value, { type: 'array' }, createContext());
          
          expect(result.valid).toBe(true);
        }),
        { numRuns: 100 }
      );
    });
  });

  describe('RangeValidator', () => {
    it('should accept numbers within min/max range', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 100 }),
          fc.integer({ min: 0, max: 100 }),
          (min, max) => {
            const [actualMin, actualMax] = min <= max ? [min, max] : [max, min];
            const value = (actualMin + actualMax) / 2;
            
            const validator = new RangeValidator();
            const result = validator.validate(
              value,
              { min: actualMin, max: actualMax },
              createContext()
            );
            
            expect(result.valid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject numbers below min', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 10, max: 100 }),
          fc.integer({ min: 0, max: 9 }),
          (min, value) => {
            const validator = new RangeValidator();
            const result = validator.validate(value, { min }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('RANGE_TOO_LOW');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject numbers above max', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 90 }),
          fc.integer({ min: 100, max: 200 }),
          (max, value) => {
            const validator = new RangeValidator();
            const result = validator.validate(value, { max }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('RANGE_TOO_HIGH');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject non-number values', () => {
      fc.assert(
        fc.property(
          fc.oneof(fc.string(), fc.boolean(), fc.object()),
          (value) => {
            const validator = new RangeValidator();
            const result = validator.validate(value, { min: 0, max: 100 }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('RANGE_NOT_NUMBER');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('PatternValidator', () => {
    it('should accept strings matching the pattern', () => {
      fc.assert(
        fc.property(
          fc.emailAddress(),
          (email) => {
            const validator = new PatternValidator();
            const emailPattern = '^[^@]+@[^@]+\\.[^@]+$';
            const result = validator.validate(email, { pattern: emailPattern }, createContext());
            
            expect(result.valid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject strings not matching the pattern', () => {
      fc.assert(
        fc.property(
          fc.string().filter(s => !s.includes('@')),
          (value) => {
            const validator = new PatternValidator();
            const emailPattern = '^[^@]+@[^@]+\\.[^@]+$';
            const result = validator.validate(value, { pattern: emailPattern }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('PATTERN_MISMATCH');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject non-string values', () => {
      fc.assert(
        fc.property(
          fc.oneof(fc.integer(), fc.boolean(), fc.object()),
          (value) => {
            const validator = new PatternValidator();
            const result = validator.validate(value, { pattern: '.*' }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('PATTERN_NOT_STRING');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('LengthValidator', () => {
    it('should accept strings within min/max length', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 5, max: 10 }),
          (length) => {
            const value = 'a'.repeat(length);
            
            const validator = new LengthValidator();
            const result = validator.validate(
              value,
              { min: 5, max: 10 },
              createContext()
            );
            
            expect(result.valid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should accept arrays within min/max length', () => {
      fc.assert(
        fc.property(
          fc.array(fc.anything(), { minLength: 5, maxLength: 10 }),
          (value) => {
            const validator = new LengthValidator();
            const result = validator.validate(
              value,
              { min: 5, max: 10 },
              createContext()
            );
            
            expect(result.valid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject strings shorter than min', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 0, maxLength: 4 }),
          (value) => {
            const validator = new LengthValidator();
            const result = validator.validate(value, { min: 5 }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('LENGTH_TOO_SHORT');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject strings longer than max', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 11, maxLength: 20 }),
          (value) => {
            const validator = new LengthValidator();
            const result = validator.validate(value, { max: 10 }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('LENGTH_TOO_LONG');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should reject non-string, non-array values', () => {
      fc.assert(
        fc.property(
          fc.oneof(fc.integer(), fc.boolean(), fc.object()),
          (value) => {
            const validator = new LengthValidator();
            const result = validator.validate(value, { min: 0, max: 10 }, createContext());
            
            expect(result.valid).toBe(false);
            expect(result.code).toBe('LENGTH_INVALID_TYPE');
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Multiple validators with parameters', () => {
    it('should apply parameters correctly across different validator types', () => {
      fc.assert(
        fc.property(
          fc.record({
            stringValue: fc.string({ minLength: 5, maxLength: 10 }),
            numberValue: fc.integer({ min: 0, max: 100 }),
            arrayValue: fc.array(fc.anything(), { minLength: 1, maxLength: 5 }),
          }),
          (data) => {
            const lengthValidator = new LengthValidator();
            const rangeValidator = new RangeValidator();
            const typeValidator = new TypeValidator();
            
            const stringResult = lengthValidator.validate(
              data.stringValue,
              { min: 5, max: 10 },
              createContext()
            );
            const numberResult = rangeValidator.validate(
              data.numberValue,
              { min: 0, max: 100 },
              createContext()
            );
            const arrayResult = lengthValidator.validate(
              data.arrayValue,
              { min: 1, max: 5 },
              createContext()
            );
            const typeResult = typeValidator.validate(
              data.stringValue,
              { type: 'string' },
              createContext()
            );
            
            expect(stringResult.valid).toBe(true);
            expect(numberResult.valid).toBe(true);
            expect(arrayResult.valid).toBe(true);
            expect(typeResult.valid).toBe(true);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

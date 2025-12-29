/**
 * Property-Based Tests for BusinessObject Model
 * Tests validate correctness properties for BusinessObject schema, currency validation, and serialization
 */

import fc from 'fast-check';
import {
  BusinessObject,
  validateBusinessObject,
  isValidCurrencyCode,
  serializeBusinessObject,
  deserializeBusinessObject,
} from './BusinessObject';
import { PricingRule } from './PricingRule';

/**
 * Arbitraries for generating test data
 */

// Valid ISO 4217 currency codes
const validCurrencyCodes = fc.constantFrom(
  'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD',
  'CNY', 'INR', 'MXN', 'BRL', 'ZAR', 'SGD', 'HKD', 'SEK',
  'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'HRK'
);

// Invalid currency codes (3 random uppercase letters that aren't valid)
const invalidCurrencyCodes = fc.string({ minLength: 3, maxLength: 3 })
  .filter(code => !isValidCurrencyCode(code));

// Pricing rule generator
const pricingRuleArbitrary = fc.record({
  type: fc.constantFrom('markup' as const, 'discount' as const),
  value: fc.integer({ min: 0, max: 100 }),
  description: fc.string({ minLength: 1, maxLength: 50 }),
});

// BusinessObject generator
const businessObjectArbitrary = fc.record({
  id: fc.uuid(),
  name: fc.string({ minLength: 1, maxLength: 100 }),
  base_price: fc.integer({ min: 0, max: 1000000 }),
  base_currency: validCurrencyCodes,
  pricing_rules: fc.array(pricingRuleArbitrary, { maxLength: 5 }),
  created_at: fc.date().map(d => d.toISOString()),
  updated_at: fc.date().map(d => d.toISOString()),
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 10: BusinessObject Schema Includes Currency and Pricing Fields
 * Validates: Requirements 4.1, 4.2, 4.5
 */
describe('Property 10: BusinessObject Schema Includes Currency and Pricing Fields', () => {
  it('should have base_currency and pricing_rules fields in valid BusinessObjects', () => {
    fc.assert(
      fc.property(businessObjectArbitrary, (obj: BusinessObject) => {
        // Validate the object structure
        const isValid = validateBusinessObject(obj);
        
        // If valid, it must have both base_currency and pricing_rules
        if (isValid) {
          expect(obj).toHaveProperty('base_currency');
          expect(obj).toHaveProperty('pricing_rules');
          expect(typeof obj.base_currency).toBe('string');
          expect(Array.isArray(obj.pricing_rules)).toBe(true);
        }
        
        return isValid;
      }),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 11: Base Currency Validation
 * Validates: Requirements 4.3
 */
describe('Property 11: Base Currency Validation', () => {
  it('should accept valid ISO 4217 currency codes', () => {
    fc.assert(
      fc.property(validCurrencyCodes, (code: string) => {
        expect(isValidCurrencyCode(code)).toBe(true);
      }),
      { numRuns: 100 }
    );
  });

  it('should reject invalid currency codes', () => {
    fc.assert(
      fc.property(invalidCurrencyCodes, (code: string) => {
        expect(isValidCurrencyCode(code)).toBe(false);
      }),
      { numRuns: 100 }
    );
  });

  it('should reject BusinessObjects with invalid base_currency', () => {
    fc.assert(
      fc.property(
        businessObjectArbitrary,
        invalidCurrencyCodes,
        (obj: BusinessObject, invalidCode: string) => {
          const invalidObj = { ...obj, base_currency: invalidCode };
          expect(validateBusinessObject(invalidObj)).toBe(false);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 12: Pricing Rules Preservation Round Trip
 * Validates: Requirements 4.4
 */
describe('Property 12: Pricing Rules Preservation Round Trip', () => {
  it('should preserve pricing_rules through serialization and deserialization', () => {
    fc.assert(
      fc.property(businessObjectArbitrary, (original: BusinessObject) => {
        // Serialize to JSON
        const json = serializeBusinessObject(original);
        
        // Deserialize back
        const deserialized = deserializeBusinessObject(json);
        
        // Pricing rules should be identical
        expect(deserialized.pricing_rules).toEqual(original.pricing_rules);
        expect(deserialized.pricing_rules.length).toBe(original.pricing_rules.length);
        
        // Each rule should be preserved
        deserialized.pricing_rules.forEach((rule, index) => {
          expect(rule.type).toBe(original.pricing_rules[index].type);
          expect(rule.value).toBe(original.pricing_rules[index].value);
          expect(rule.description).toBe(original.pricing_rules[index].description);
        });
      }),
      { numRuns: 100 }
    );
  });

  it('should preserve all BusinessObject fields through round trip', () => {
    fc.assert(
      fc.property(businessObjectArbitrary, (original: BusinessObject) => {
        // Serialize and deserialize
        const json = serializeBusinessObject(original);
        const deserialized = deserializeBusinessObject(json);
        
        // All fields should match
        expect(deserialized).toEqual(original);
      }),
      { numRuns: 100 }
    );
  });
});

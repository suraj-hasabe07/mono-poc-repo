/**
 * Property-Based Tests for Pricing Calculation Engine
 * Feature: poc-6-compliance-multicurrency-notifications
 */

import fc from 'fast-check';
import {
  calculatePrice,
  PricingCalculationInput,
  PricingCalculationOutput,
} from './PricingCalculationEngine';
import { PricingRule } from '../models/PricingRule';

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 6: Currency Conversion Applies Correct Exchange Rate
 * Validates: Requirements 3.1, 3.4
 */
describe('Property 6: Currency Conversion Applies Correct Exchange Rate', () => {
  it('should apply the correct exchange rate for currency conversion', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 50, max: 200 }).map(n => n / 100),
        (basePrice, exchangeRate) => {
          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: 'EUR',
            pricing_rules: [],
            exchange_rates: { USD_EUR: exchangeRate },
          };

          const output = calculatePrice(input);

          // The final price should be base price * exchange rate (rounded to 2 decimals)
          const expectedFinalPrice =
            Math.round(basePrice * exchangeRate * 100) / 100;
          expect(output.final_price).toBe(expectedFinalPrice);
          expect(output.exchange_rate).toBe(exchangeRate);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 7: Pricing Rules Applied Before Currency Conversion
 * Validates: Requirements 3.2, 8.1, 8.2, 8.3, 8.4
 */
describe('Property 7: Pricing Rules Applied Before Currency Conversion', () => {
  it('should apply pricing rules before currency conversion', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 50, max: 200 }).map(n => n / 100),
        fc.integer({ min: 1, max: 5000 }).map(n => n / 100),
        (basePrice, exchangeRate, markupPercent) => {
          const rules: PricingRule[] = [
            {
              type: 'markup',
              value: markupPercent,
              description: 'Test markup',
            },
          ];

          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: 'EUR',
            pricing_rules: rules,
            exchange_rates: { USD_EUR: exchangeRate },
          };

          const output = calculatePrice(input);

          // Calculate expected price: (base * (1 + markup%)) * exchangeRate
          const priceAfterMarkup =
            Math.round(basePrice * (1 + markupPercent / 100) * 100) / 100;
          const expectedFinalPrice =
            Math.round(priceAfterMarkup * exchangeRate * 100) / 100;

          expect(output.price_after_rules).toBe(priceAfterMarkup);
          expect(output.final_price).toBe(expectedFinalPrice);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 8: Pricing Calculation Returns Target Currency
 * Validates: Requirements 3.3
 */
describe('Property 8: Pricing Calculation Returns Target Currency', () => {
  it('should return the target currency in the output', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 50, max: 200 }).map(n => n / 100),
        (basePrice, exchangeRate) => {
          const targetCurrency = 'EUR';
          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: targetCurrency,
            pricing_rules: [],
            exchange_rates: { USD_EUR: exchangeRate },
          };

          const output = calculatePrice(input);

          expect(output.target_currency).toBe(targetCurrency);
          expect(output.final_price).toBeDefined();
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 9: Currency Values Maintain Two Decimal Precision
 * Validates: Requirements 3.5
 */
describe('Property 9: Currency Values Maintain Two Decimal Precision', () => {
  it('should maintain exactly two decimal places for all currency values', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 50, max: 200 }).map(n => n / 100),
        (basePrice, exchangeRate) => {
          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: 'EUR',
            pricing_rules: [],
            exchange_rates: { USD_EUR: exchangeRate },
          };

          const output = calculatePrice(input);

          // Check that final_price has at most 2 decimal places
          const decimalPlaces = (output.final_price.toString().split('.')[1] ||
            '').length;
          expect(decimalPlaces).toBeLessThanOrEqual(2);

          // Verify by converting to cents and back
          const centsValue = Math.round(output.final_price * 100);
          const reconstructed = centsValue / 100;
          expect(output.final_price).toBe(reconstructed);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 25: Markup Rule Increases Price Correctly
 * Validates: Requirements 8.2
 */
describe('Property 25: Markup Rule Increases Price Correctly', () => {
  it('should increase the base price by the markup percentage', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 100, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 100, max: 10000 }).map(n => n / 100),
        (basePrice, markupPercent) => {
          const rules: PricingRule[] = [
            {
              type: 'markup',
              value: markupPercent,
              description: 'Test markup',
            },
          ];

          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: 'USD',
            pricing_rules: rules,
            exchange_rates: { USD_USD: 1 },
          };

          const output = calculatePrice(input);

          // Expected: base * (1 + markup%)
          const expectedPrice =
            Math.round(basePrice * (1 + markupPercent / 100) * 100) / 100;
          expect(output.price_after_rules).toBe(expectedPrice);
          expect(output.price_after_rules).toBeGreaterThanOrEqual(basePrice);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 26: Discount Rule Decreases Price Correctly
 * Validates: Requirements 8.3
 */
describe('Property 26: Discount Rule Decreases Price Correctly', () => {
  it('should decrease the base price by the discount amount', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1000, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 1, max: 10000 }).map(n => n / 100),
        (basePrice, discountAmount) => {
          // Ensure discount doesn't exceed base price
          const actualDiscount = Math.min(discountAmount, basePrice - 0.01);

          const rules: PricingRule[] = [
            {
              type: 'discount',
              value: actualDiscount,
              description: 'Test discount',
            },
          ];

          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: 'USD',
            pricing_rules: rules,
            exchange_rates: { USD_USD: 1 },
          };

          const output = calculatePrice(input);

          // Expected: base - discount
          const expectedPrice =
            Math.round((basePrice - actualDiscount) * 100) / 100;
          expect(output.price_after_rules).toBe(expectedPrice);
          expect(output.price_after_rules).toBeLessThan(basePrice);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 27: Calculation Trail Preserved
 * Validates: Requirements 8.5
 */
describe('Property 27: Calculation Trail Preserved', () => {
  it('should preserve the calculation trail with all intermediate values', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 1, max: 1000000 }).map(n => n / 100),
        fc.integer({ min: 50, max: 200 }).map(n => n / 100),
        (basePrice, exchangeRate) => {
          const rules: PricingRule[] = [
            {
              type: 'markup',
              value: 10,
              description: 'Markup 1',
            },
            {
              type: 'discount',
              value: 5,
              description: 'Discount 1',
            },
          ];

          const input: PricingCalculationInput = {
            base_price: basePrice,
            base_currency: 'USD',
            target_currency: 'EUR',
            pricing_rules: rules,
            exchange_rates: { USD_EUR: exchangeRate },
          };

          const output = calculatePrice(input);

          // Calculation trail should have:
          // 1. Base price
          // 2. After markup
          // 3. After discount
          // 4. After currency conversion
          expect(output.calculation_trail.length).toBeGreaterThanOrEqual(4);
          expect(output.calculation_trail[0].value).toBe(basePrice);
          expect(output.calculation_trail[output.calculation_trail.length - 1].value).toBe(
            output.final_price
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

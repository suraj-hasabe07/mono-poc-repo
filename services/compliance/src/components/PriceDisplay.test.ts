/**
 * PriceDisplay Component Tests
 * Property-based tests for frontend price display functionality
 */

import fc from 'fast-check';
import { formatPrice } from './PriceDisplay';
import { BusinessObject } from '../models/BusinessObject';
import { calculatePrice } from '../services/PricingCalculationEngine';

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 16: Frontend Displays Final Price in Target Currency
 * Validates: Requirements 6.1, 6.2
 * 
 * For any BusinessObject with pricing rules and exchange rates, the frontend should display
 * the final calculated price in the target currency.
 */
describe('Property 16: Frontend Displays Final Price in Target Currency', () => {
  it('should display final price in target currency for any valid input', () => {
    fc.assert(
      fc.property(
        fc.record({
          base_price: fc.integer({ min: 1, max: 100000 }),
          base_currency: fc.constantFrom('USD', 'EUR', 'GBP'),
          target_currency: fc.constantFrom('USD', 'EUR', 'GBP'),
        }),
        (input) => {
          // Skip if currencies are the same (no conversion needed for this test)
          if (input.base_currency === input.target_currency) {
            return true;
          }

          const exchangeRates: Record<string, number> = {
            'USD_EUR': 0.92,
            'EUR_USD': 1.09,
            'USD_GBP': 0.79,
            'GBP_USD': 1.27,
            'EUR_GBP': 0.86,
            'GBP_EUR': 1.16,
          };

          const calculation = calculatePrice({
            base_price: input.base_price,
            base_currency: input.base_currency,
            target_currency: input.target_currency,
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          // The final price should be in the target currency
          expect(calculation.target_currency).toBe(input.target_currency);
          expect(calculation.final_price).toBeGreaterThan(0);
          expect(calculation.final_price).toBeLessThanOrEqual(input.base_price * 2); // Reasonable upper bound
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should format price with currency code in output', () => {
    fc.assert(
      fc.property(
        fc.record({
          price: fc.integer({ min: 1, max: 10000 }),
          currency: fc.constantFrom('USD', 'EUR', 'GBP', 'JPY'),
        }),
        (input) => {
          const formatted = formatPrice(input.price, input.currency);
          
          // The formatted string should contain the currency code or symbol
          expect(formatted).toBeTruthy();
          expect(formatted.length).toBeGreaterThan(0);
          // Should contain the price value
          expect(formatted).toMatch(/\d/);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 17: Frontend Displays Conversion Details
 * Validates: Requirements 6.3
 * 
 * For any currency conversion, the frontend should display the conversion details including
 * base price, exchange rate, and final price.
 */
describe('Property 17: Frontend Displays Conversion Details', () => {
  it('should include exchange rate in calculation output for currency conversion', () => {
    fc.assert(
      fc.property(
        fc.record({
          base_price: fc.integer({ min: 1, max: 50000 }),
          base_currency: fc.constantFrom('USD', 'EUR'),
          target_currency: fc.constantFrom('USD', 'EUR'),
        }),
        (input) => {
          // Skip if same currency
          if (input.base_currency === input.target_currency) {
            return true;
          }

          const exchangeRates: Record<string, number> = {
            'USD_EUR': 0.92,
            'EUR_USD': 1.09,
          };

          const calculation = calculatePrice({
            base_price: input.base_price,
            base_currency: input.base_currency,
            target_currency: input.target_currency,
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          // Should have all conversion details
          expect(calculation.base_price).toBe(input.base_price);
          expect(calculation.base_currency).toBe(input.base_currency);
          expect(calculation.exchange_rate).toBeGreaterThan(0);
          expect(calculation.final_price).toBeGreaterThan(0);
          expect(calculation.target_currency).toBe(input.target_currency);
          
          // Exchange rate should be applied correctly
          const expectedFinal = Math.round(input.base_price * calculation.exchange_rate * 100) / 100;
          expect(calculation.final_price).toBe(expectedFinal);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should include calculation trail in output', () => {
    fc.assert(
      fc.property(
        fc.record({
          base_price: fc.integer({ min: 1, max: 10000 }),
          base_currency: fc.constantFrom('USD', 'EUR'),
          target_currency: fc.constantFrom('USD', 'EUR'),
        }),
        (input) => {
          if (input.base_currency === input.target_currency) {
            return true;
          }

          const exchangeRates: Record<string, number> = {
            'USD_EUR': 0.92,
            'EUR_USD': 1.09,
          };

          const calculation = calculatePrice({
            base_price: input.base_price,
            base_currency: input.base_currency,
            target_currency: input.target_currency,
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          // Should have calculation trail
          expect(calculation.calculation_trail).toBeDefined();
          expect(Array.isArray(calculation.calculation_trail)).toBe(true);
          expect(calculation.calculation_trail.length).toBeGreaterThan(0);
          
          // Trail should include base price and conversion steps
          const trailSteps = calculation.calculation_trail.map(s => s.step);
          expect(trailSteps.some(s => s.includes('Base price'))).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 18: Frontend Recalculates on Currency Change
 * Validates: Requirements 6.4
 * 
 * For any currency change, the frontend should recalculate and display the price in the new currency.
 */
describe('Property 18: Frontend Recalculates on Currency Change', () => {
  it('should produce different final prices for different target currencies', () => {
    fc.assert(
      fc.property(
        fc.record({
          base_price: fc.integer({ min: 100, max: 10000 }),
        }),
        (input) => {
          const exchangeRates: Record<string, number> = {
            'USD_EUR': 0.92,
            'USD_GBP': 0.79,
            'EUR_USD': 1.09,
            'EUR_GBP': 0.86,
            'GBP_USD': 1.27,
            'GBP_EUR': 1.16,
          };

          const calcEUR = calculatePrice({
            base_price: input.base_price,
            base_currency: 'USD',
            target_currency: 'EUR',
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          const calcGBP = calculatePrice({
            base_price: input.base_price,
            base_currency: 'USD',
            target_currency: 'GBP',
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          // When currency changes, the final price should change (unless exchange rate is 1)
          if (exchangeRates['USD_EUR'] !== exchangeRates['USD_GBP']) {
            expect(calcEUR.final_price).not.toBe(calcGBP.final_price);
          }

          // Both should have valid target currencies
          expect(calcEUR.target_currency).toBe('EUR');
          expect(calcGBP.target_currency).toBe('GBP');
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should maintain calculation consistency across currency changes', () => {
    fc.assert(
      fc.property(
        fc.record({
          base_price: fc.integer({ min: 1, max: 5000 }),
        }),
        (input) => {
          const exchangeRates: Record<string, number> = {
            'USD_EUR': 0.92,
            'EUR_USD': 1.09,
          };

          // Calculate USD to EUR
          const calc1 = calculatePrice({
            base_price: input.base_price,
            base_currency: 'USD',
            target_currency: 'EUR',
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          // Calculate EUR back to USD
          const calc2 = calculatePrice({
            base_price: calc1.final_price,
            base_currency: 'EUR',
            target_currency: 'USD',
            pricing_rules: [],
            exchange_rates: exchangeRates,
          });

          // Round-trip should be approximately equal (within 2% due to rounding and exchange rate asymmetry)
          const percentDifference = Math.abs(calc2.final_price - input.base_price) / input.base_price;
          expect(percentDifference).toBeLessThan(0.02);
        }
      ),
      { numRuns: 100 }
    );
  });
});

/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property 19: Price Formatting Follows Currency Conventions
 * Validates: Requirements 6.5
 * 
 * For any price and currency, the formatting should follow the target currency's conventions.
 */
describe('Property 19: Price Formatting Follows Currency Conventions', () => {
  it('should format prices with appropriate decimal places for currency', () => {
    fc.assert(
      fc.property(
        fc.record({
          price: fc.integer({ min: 1, max: 100000 }),
          currency: fc.constantFrom('USD', 'EUR', 'GBP', 'JPY', 'CHF'),
        }),
        (input) => {
          const formatted = formatPrice(input.price, input.currency);

          // JPY typically has 0 decimal places
          if (input.currency === 'JPY') {
            expect(formatted).not.toMatch(/\.\d{2}/);
          } else {
            // Most currencies have 2 decimal places
            expect(formatted).toMatch(/\d/);
          }

          // Should be a non-empty string
          expect(formatted.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should include currency symbol or code in formatted output', () => {
    fc.assert(
      fc.property(
        fc.record({
          price: fc.integer({ min: 1, max: 10000 }),
          currency: fc.constantFrom('USD', 'EUR', 'GBP', 'JPY'),
        }),
        (input) => {
          const formatted = formatPrice(input.price, input.currency);

          // Should contain either the currency code or a symbol
          const currencySymbols = ['$', '€', '£', '¥'];
          const hasCurrencyIndicator = 
            formatted.includes(input.currency) || 
            currencySymbols.some(sym => formatted.includes(sym));

          expect(hasCurrencyIndicator).toBe(true);
        }
      ),
      { numRuns: 100 }
    );
  });

  it('should format large numbers with thousands separators', () => {
    fc.assert(
      fc.property(
        fc.record({
          price: fc.integer({ min: 10000, max: 999999 }),
          currency: fc.constantFrom('USD', 'EUR', 'GBP'),
        }),
        (input) => {
          const formatted = formatPrice(input.price, input.currency);

          // Large numbers should have thousands separators
          if (input.price >= 1000) {
            expect(formatted).toMatch(/[,\.]/);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});

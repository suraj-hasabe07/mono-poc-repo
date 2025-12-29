/**
 * BusinessObject Model
 * Represents a core entity with financial and audit properties
 */

import { PricingRule, validatePricingRules } from './PricingRule';

export interface BusinessObject {
  id: string;
  name: string;
  base_price: number;
  base_currency: string; // ISO 4217 currency code
  pricing_rules: PricingRule[];
  created_at: string; // ISO8601 format
  updated_at: string; // ISO8601 format
}

/**
 * ISO 4217 currency codes (common subset)
 */
const VALID_CURRENCY_CODES = new Set([
  'USD', 'EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD',
  'CNY', 'INR', 'MXN', 'BRL', 'ZAR', 'SGD', 'HKD', 'SEK',
  'NOK', 'DKK', 'PLN', 'CZK', 'HUF', 'RON', 'BGN', 'HRK'
]);

/**
 * Validates that a currency code is a valid ISO 4217 code
 */
export function isValidCurrencyCode(code: string): boolean {
  return VALID_CURRENCY_CODES.has(code);
}

/**
 * Validates that a BusinessObject has all required fields with appropriate types
 */
export function validateBusinessObject(obj: any): obj is BusinessObject {
  return (
    typeof obj.id === 'string' &&
    typeof obj.name === 'string' &&
    typeof obj.base_price === 'number' &&
    obj.base_price >= 0 &&
    typeof obj.base_currency === 'string' &&
    isValidCurrencyCode(obj.base_currency) &&
    validatePricingRules(obj.pricing_rules) &&
    typeof obj.created_at === 'string' &&
    typeof obj.updated_at === 'string'
  );
}

/**
 * Serializes a BusinessObject to JSON
 */
export function serializeBusinessObject(obj: BusinessObject): string {
  return JSON.stringify(obj);
}

/**
 * Deserializes a JSON string to a BusinessObject
 */
export function deserializeBusinessObject(json: string): BusinessObject {
  const parsed = JSON.parse(json);
  if (!validateBusinessObject(parsed)) {
    throw new Error('Invalid BusinessObject structure');
  }
  return parsed;
}

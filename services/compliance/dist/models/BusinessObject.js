"use strict";
/**
 * BusinessObject Model
 * Represents a core entity with financial and audit properties
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidCurrencyCode = isValidCurrencyCode;
exports.validateBusinessObject = validateBusinessObject;
exports.serializeBusinessObject = serializeBusinessObject;
exports.deserializeBusinessObject = deserializeBusinessObject;
const PricingRule_1 = require("./PricingRule");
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
function isValidCurrencyCode(code) {
    return VALID_CURRENCY_CODES.has(code);
}
/**
 * Validates that a BusinessObject has all required fields with appropriate types
 */
function validateBusinessObject(obj) {
    return (typeof obj.id === 'string' &&
        typeof obj.name === 'string' &&
        typeof obj.base_price === 'number' &&
        obj.base_price >= 0 &&
        typeof obj.base_currency === 'string' &&
        isValidCurrencyCode(obj.base_currency) &&
        (0, PricingRule_1.validatePricingRules)(obj.pricing_rules) &&
        typeof obj.created_at === 'string' &&
        typeof obj.updated_at === 'string');
}
/**
 * Serializes a BusinessObject to JSON
 */
function serializeBusinessObject(obj) {
    return JSON.stringify(obj);
}
/**
 * Deserializes a JSON string to a BusinessObject
 */
function deserializeBusinessObject(json) {
    const parsed = JSON.parse(json);
    if (!validateBusinessObject(parsed)) {
        throw new Error('Invalid BusinessObject structure');
    }
    return parsed;
}
//# sourceMappingURL=BusinessObject.js.map
"use strict";
/**
 * PricingRule Model
 * Represents a configuration that defines how base prices are transformed
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validatePricingRule = validatePricingRule;
exports.validatePricingRules = validatePricingRules;
/**
 * Validates that a PricingRule has all required fields with appropriate types
 */
function validatePricingRule(rule) {
    return (typeof rule.type === 'string' &&
        ['markup', 'discount'].includes(rule.type) &&
        typeof rule.value === 'number' &&
        rule.value >= 0 &&
        typeof rule.description === 'string');
}
/**
 * Validates an array of pricing rules
 */
function validatePricingRules(rules) {
    return (Array.isArray(rules) &&
        rules.every(rule => validatePricingRule(rule)));
}
//# sourceMappingURL=PricingRule.js.map
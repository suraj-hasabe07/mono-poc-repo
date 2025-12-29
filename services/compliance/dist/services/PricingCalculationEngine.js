"use strict";
/**
 * Pricing Calculation Engine
 * Handles multi-currency pricing calculations with pricing rules and exchange rates
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.calculatePrice = calculatePrice;
/**
 * Rounds a number to exactly 2 decimal places
 */
function roundToTwoDecimals(value) {
    return Math.round(value * 100) / 100;
}
/**
 * Gets the exchange rate for a currency pair
 * Supports both directions: USD_EUR and EUR_USD
 */
function getExchangeRate(base_currency, target_currency, exchange_rates) {
    // Try direct lookup
    const directKey = `${base_currency}_${target_currency}`;
    if (directKey in exchange_rates) {
        return exchange_rates[directKey];
    }
    // Try reverse lookup and invert
    const reverseKey = `${target_currency}_${base_currency}`;
    if (reverseKey in exchange_rates) {
        return 1 / exchange_rates[reverseKey];
    }
    throw new Error(`Exchange rate not found for ${base_currency} to ${target_currency}`);
}
/**
 * Applies a single pricing rule to a price
 */
function applyPricingRule(price, rule) {
    if (rule.type === 'markup') {
        // Markup is a percentage increase
        return price * (1 + rule.value / 100);
    }
    else if (rule.type === 'discount') {
        // Discount is an absolute amount decrease
        return price - rule.value;
    }
    return price;
}
/**
 * Calculates the final price with pricing rules and currency conversion
 * Pricing rules are applied before currency conversion
 */
function calculatePrice(input) {
    const trail = [];
    // Start with base price
    let currentPrice = roundToTwoDecimals(input.base_price);
    trail.push({
        step: 'Base price',
        value: currentPrice,
    });
    // Apply pricing rules sequentially
    for (const rule of input.pricing_rules) {
        currentPrice = applyPricingRule(currentPrice, rule);
        currentPrice = roundToTwoDecimals(currentPrice);
        trail.push({
            step: `Applied ${rule.type}: ${rule.description}`,
            value: currentPrice,
        });
    }
    const priceAfterRules = currentPrice;
    // Get exchange rate
    const exchangeRate = getExchangeRate(input.base_currency, input.target_currency, input.exchange_rates);
    // Apply currency conversion
    let finalPrice = currentPrice * exchangeRate;
    finalPrice = roundToTwoDecimals(finalPrice);
    trail.push({
        step: `Currency conversion (${input.base_currency} to ${input.target_currency})`,
        value: finalPrice,
    });
    return {
        base_price: input.base_price,
        base_currency: input.base_currency,
        price_after_rules: priceAfterRules,
        exchange_rate: exchangeRate,
        final_price: finalPrice,
        target_currency: input.target_currency,
        calculation_trail: trail,
    };
}
//# sourceMappingURL=PricingCalculationEngine.js.map
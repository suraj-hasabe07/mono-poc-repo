/**
 * Pricing Calculation Engine
 * Handles multi-currency pricing calculations with pricing rules and exchange rates
 */

import { PricingRule } from '../models/PricingRule';

export interface PricingCalculationInput {
  base_price: number;
  base_currency: string;
  target_currency: string;
  pricing_rules: PricingRule[];
  exchange_rates: Record<string, number>; // e.g., { 'USD_EUR': 0.92 }
}

export interface PricingCalculationOutput {
  base_price: number;
  base_currency: string;
  price_after_rules: number;
  exchange_rate: number;
  final_price: number;
  target_currency: string;
  calculation_trail: CalculationStep[];
}

export interface CalculationStep {
  step: string;
  value: number;
}

/**
 * Rounds a number to exactly 2 decimal places
 */
function roundToTwoDecimals(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Gets the exchange rate for a currency pair
 * Supports both directions: USD_EUR and EUR_USD
 */
function getExchangeRate(
  base_currency: string,
  target_currency: string,
  exchange_rates: Record<string, number>
): number {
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

  throw new Error(
    `Exchange rate not found for ${base_currency} to ${target_currency}`
  );
}

/**
 * Applies a single pricing rule to a price
 */
function applyPricingRule(price: number, rule: PricingRule): number {
  if (rule.type === 'markup') {
    // Markup is a percentage increase
    return price * (1 + rule.value / 100);
  } else if (rule.type === 'discount') {
    // Discount is an absolute amount decrease
    return price - rule.value;
  }
  return price;
}

/**
 * Calculates the final price with pricing rules and currency conversion
 * Pricing rules are applied before currency conversion
 */
export function calculatePrice(
  input: PricingCalculationInput
): PricingCalculationOutput {
  const trail: CalculationStep[] = [];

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
  const exchangeRate = getExchangeRate(
    input.base_currency,
    input.target_currency,
    input.exchange_rates
  );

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

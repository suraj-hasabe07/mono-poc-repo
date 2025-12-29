/**
 * PricingRule Model
 * Represents a configuration that defines how base prices are transformed
 */

export type RuleType = 'markup' | 'discount';

export interface PricingRule {
  type: RuleType;
  value: number; // Percentage for markup, absolute amount for discount
  description: string;
}

/**
 * Validates that a PricingRule has all required fields with appropriate types
 */
export function validatePricingRule(rule: any): rule is PricingRule {
  return (
    typeof rule.type === 'string' &&
    ['markup', 'discount'].includes(rule.type) &&
    typeof rule.value === 'number' &&
    rule.value >= 0 &&
    typeof rule.description === 'string'
  );
}

/**
 * Validates an array of pricing rules
 */
export function validatePricingRules(rules: any): rules is PricingRule[] {
  return (
    Array.isArray(rules) &&
    rules.every(rule => validatePricingRule(rule))
  );
}

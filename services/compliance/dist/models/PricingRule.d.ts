/**
 * PricingRule Model
 * Represents a configuration that defines how base prices are transformed
 */
export type RuleType = 'markup' | 'discount';
export interface PricingRule {
    type: RuleType;
    value: number;
    description: string;
}
/**
 * Validates that a PricingRule has all required fields with appropriate types
 */
export declare function validatePricingRule(rule: any): rule is PricingRule;
/**
 * Validates an array of pricing rules
 */
export declare function validatePricingRules(rules: any): rules is PricingRule[];
//# sourceMappingURL=PricingRule.d.ts.map
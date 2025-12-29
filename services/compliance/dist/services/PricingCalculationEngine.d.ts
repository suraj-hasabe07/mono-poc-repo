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
    exchange_rates: Record<string, number>;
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
 * Calculates the final price with pricing rules and currency conversion
 * Pricing rules are applied before currency conversion
 */
export declare function calculatePrice(input: PricingCalculationInput): PricingCalculationOutput;
//# sourceMappingURL=PricingCalculationEngine.d.ts.map
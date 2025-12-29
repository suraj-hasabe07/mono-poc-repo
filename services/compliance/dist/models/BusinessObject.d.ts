/**
 * BusinessObject Model
 * Represents a core entity with financial and audit properties
 */
import { PricingRule } from './PricingRule';
export interface BusinessObject {
    id: string;
    name: string;
    base_price: number;
    base_currency: string;
    pricing_rules: PricingRule[];
    created_at: string;
    updated_at: string;
}
/**
 * Validates that a currency code is a valid ISO 4217 code
 */
export declare function isValidCurrencyCode(code: string): boolean;
/**
 * Validates that a BusinessObject has all required fields with appropriate types
 */
export declare function validateBusinessObject(obj: any): obj is BusinessObject;
/**
 * Serializes a BusinessObject to JSON
 */
export declare function serializeBusinessObject(obj: BusinessObject): string;
/**
 * Deserializes a JSON string to a BusinessObject
 */
export declare function deserializeBusinessObject(json: string): BusinessObject;
//# sourceMappingURL=BusinessObject.d.ts.map
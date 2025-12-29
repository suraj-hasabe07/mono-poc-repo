/**
 * PriceDisplay Component
 * Displays BusinessObject with pricing information, currency conversion, and formatting
 */
import React from 'react';
import { BusinessObject } from '../models/BusinessObject';
interface PriceDisplayProps {
    businessObject: BusinessObject;
    targetCurrency: string;
    exchangeRates: Record<string, number>;
}
/**
 * Formats a price according to currency conventions
 */
export declare function formatPrice(amount: number, currencyCode: string): string;
/**
 * PriceDisplay Component
 * Displays pricing information with currency conversion and formatting
 */
export declare const PriceDisplay: React.FC<PriceDisplayProps>;
export default PriceDisplay;
//# sourceMappingURL=PriceDisplay.d.ts.map
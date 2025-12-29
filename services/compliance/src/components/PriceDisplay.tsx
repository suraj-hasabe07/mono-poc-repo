/**
 * PriceDisplay Component
 * Displays BusinessObject with pricing information, currency conversion, and formatting
 */

import React, { useState } from 'react';
import { BusinessObject } from '../models/BusinessObject';
import { calculatePrice, PricingCalculationOutput } from '../services/PricingCalculationEngine';

interface PriceDisplayProps {
  businessObject: BusinessObject;
  targetCurrency: string;
  exchangeRates: Record<string, number>;
}

/**
 * Currency formatting conventions
 * Maps currency codes to their formatting rules
 */
const CURRENCY_FORMATS: Record<string, { symbol: string; position: 'before' | 'after'; separator: string; decimals: number }> = {
  USD: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  EUR: { symbol: '€', position: 'after', separator: '.', decimals: 2 },
  GBP: { symbol: '£', position: 'before', separator: ',', decimals: 2 },
  JPY: { symbol: '¥', position: 'before', separator: ',', decimals: 0 },
  CHF: { symbol: 'CHF', position: 'before', separator: ',', decimals: 2 },
  CAD: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  AUD: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  NZD: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  CNY: { symbol: '¥', position: 'before', separator: ',', decimals: 2 },
  INR: { symbol: '₹', position: 'before', separator: ',', decimals: 2 },
  MXN: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  BRL: { symbol: 'R$', position: 'before', separator: '.', decimals: 2 },
  ZAR: { symbol: 'R', position: 'before', separator: ',', decimals: 2 },
  SGD: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  HKD: { symbol: '$', position: 'before', separator: ',', decimals: 2 },
  SEK: { symbol: 'kr', position: 'after', separator: ',', decimals: 2 },
  NOK: { symbol: 'kr', position: 'after', separator: ',', decimals: 2 },
  DKK: { symbol: 'kr', position: 'after', separator: ',', decimals: 2 },
  PLN: { symbol: 'zł', position: 'after', separator: ',', decimals: 2 },
  CZK: { symbol: 'Kč', position: 'after', separator: ',', decimals: 2 },
  HUF: { symbol: 'Ft', position: 'after', separator: ',', decimals: 0 },
  RON: { symbol: 'lei', position: 'after', separator: ',', decimals: 2 },
  BGN: { symbol: 'лв', position: 'after', separator: ',', decimals: 2 },
  HRK: { symbol: 'kn', position: 'after', separator: ',', decimals: 2 },
};

/**
 * Formats a price according to currency conventions
 */
export function formatPrice(amount: number, currencyCode: string): string {
  const format = CURRENCY_FORMATS[currencyCode] || { symbol: currencyCode, position: 'before', separator: ',', decimals: 2 };
  
  // Format the number with thousands separator and decimals
  const parts = amount.toFixed(format.decimals).split('.');
  const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, format.separator);
  const decimalPart = parts[1] || '';
  
  const formattedNumber = decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
  
  if (format.position === 'before') {
    return `${format.symbol}${formattedNumber}`;
  } else {
    return `${formattedNumber} ${format.symbol}`;
  }
}

/**
 * PriceDisplay Component
 * Displays pricing information with currency conversion and formatting
 */
export const PriceDisplay: React.FC<PriceDisplayProps> = ({
  businessObject,
  targetCurrency,
  exchangeRates,
}) => {
  const [selectedCurrency, setSelectedCurrency] = useState(targetCurrency);

  // Calculate pricing
  let calculation: PricingCalculationOutput | null = null;
  let error: string | null = null;

  try {
    calculation = calculatePrice({
      base_price: businessObject.base_price,
      base_currency: businessObject.base_currency,
      target_currency: selectedCurrency,
      pricing_rules: businessObject.pricing_rules,
      exchange_rates: exchangeRates,
    });
  } catch (e) {
    error = e instanceof Error ? e.message : 'Calculation error';
  }

  const handleCurrencyChange = (newCurrency: string) => {
    setSelectedCurrency(newCurrency);
  };

  if (error) {
    return <div className="price-display error">Error: {error}</div>;
  }

  if (!calculation) {
    return <div className="price-display loading">Loading...</div>;
  }

  return (
    <div className="price-display">
      <h2>{businessObject.name}</h2>

      {/* Base Price */}
      <div className="price-section">
        <label>Base Price:</label>
        <span className="price-value">
          {formatPrice(calculation.base_price, calculation.base_currency)}
        </span>
      </div>

      {/* Pricing Rules */}
      {businessObject.pricing_rules.length > 0 && (
        <div className="pricing-rules-section">
          <label>Pricing Rules Applied:</label>
          <ul className="pricing-rules-list">
            {businessObject.pricing_rules.map((rule, index) => (
              <li key={index}>
                {rule.type === 'markup' ? '+' : '-'} {rule.value}
                {rule.type === 'markup' ? '%' : ''} - {rule.description}
              </li>
            ))}
          </ul>
          <div className="price-after-rules">
            Price after rules: {formatPrice(calculation.price_after_rules, calculation.base_currency)}
          </div>
        </div>
      )}

      {/* Currency Conversion Details */}
      {selectedCurrency !== businessObject.base_currency && (
        <div className="conversion-details-section">
          <label>Currency Conversion:</label>
          <div className="conversion-detail">
            Exchange Rate ({businessObject.base_currency} → {selectedCurrency}): {calculation.exchange_rate.toFixed(6)}
          </div>
        </div>
      )}

      {/* Final Price */}
      <div className="final-price-section">
        <label>Final Price:</label>
        <span className="final-price-value">
          {formatPrice(calculation.final_price, selectedCurrency)}
        </span>
      </div>

      {/* Currency Selector */}
      <div className="currency-selector-section">
        <label htmlFor="currency-select">Display in Currency:</label>
        <select
          id="currency-select"
          value={selectedCurrency}
          onChange={(e) => handleCurrencyChange(e.target.value)}
          className="currency-select"
        >
          {Object.keys(CURRENCY_FORMATS).map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

export default PriceDisplay;

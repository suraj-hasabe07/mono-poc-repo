"use strict";
/**
 * PriceDisplay Component
 * Displays BusinessObject with pricing information, currency conversion, and formatting
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PriceDisplay = void 0;
exports.formatPrice = formatPrice;
const react_1 = __importStar(require("react"));
const PricingCalculationEngine_1 = require("../services/PricingCalculationEngine");
/**
 * Currency formatting conventions
 * Maps currency codes to their formatting rules
 */
const CURRENCY_FORMATS = {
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
function formatPrice(amount, currencyCode) {
    const format = CURRENCY_FORMATS[currencyCode] || { symbol: currencyCode, position: 'before', separator: ',', decimals: 2 };
    // Format the number with thousands separator and decimals
    const parts = amount.toFixed(format.decimals).split('.');
    const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, format.separator);
    const decimalPart = parts[1] || '';
    const formattedNumber = decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
    if (format.position === 'before') {
        return `${format.symbol}${formattedNumber}`;
    }
    else {
        return `${formattedNumber} ${format.symbol}`;
    }
}
/**
 * PriceDisplay Component
 * Displays pricing information with currency conversion and formatting
 */
const PriceDisplay = ({ businessObject, targetCurrency, exchangeRates, }) => {
    const [selectedCurrency, setSelectedCurrency] = (0, react_1.useState)(targetCurrency);
    // Calculate pricing
    let calculation = null;
    let error = null;
    try {
        calculation = (0, PricingCalculationEngine_1.calculatePrice)({
            base_price: businessObject.base_price,
            base_currency: businessObject.base_currency,
            target_currency: selectedCurrency,
            pricing_rules: businessObject.pricing_rules,
            exchange_rates: exchangeRates,
        });
    }
    catch (e) {
        error = e instanceof Error ? e.message : 'Calculation error';
    }
    const handleCurrencyChange = (newCurrency) => {
        setSelectedCurrency(newCurrency);
    };
    if (error) {
        return react_1.default.createElement("div", { className: "price-display error" },
            "Error: ",
            error);
    }
    if (!calculation) {
        return react_1.default.createElement("div", { className: "price-display loading" }, "Loading...");
    }
    return (react_1.default.createElement("div", { className: "price-display" },
        react_1.default.createElement("h2", null, businessObject.name),
        react_1.default.createElement("div", { className: "price-section" },
            react_1.default.createElement("label", null, "Base Price:"),
            react_1.default.createElement("span", { className: "price-value" }, formatPrice(calculation.base_price, calculation.base_currency))),
        businessObject.pricing_rules.length > 0 && (react_1.default.createElement("div", { className: "pricing-rules-section" },
            react_1.default.createElement("label", null, "Pricing Rules Applied:"),
            react_1.default.createElement("ul", { className: "pricing-rules-list" }, businessObject.pricing_rules.map((rule, index) => (react_1.default.createElement("li", { key: index },
                rule.type === 'markup' ? '+' : '-',
                " ",
                rule.value,
                rule.type === 'markup' ? '%' : '',
                " - ",
                rule.description)))),
            react_1.default.createElement("div", { className: "price-after-rules" },
                "Price after rules: ",
                formatPrice(calculation.price_after_rules, calculation.base_currency)))),
        selectedCurrency !== businessObject.base_currency && (react_1.default.createElement("div", { className: "conversion-details-section" },
            react_1.default.createElement("label", null, "Currency Conversion:"),
            react_1.default.createElement("div", { className: "conversion-detail" },
                "Exchange Rate (",
                businessObject.base_currency,
                " \u2192 ",
                selectedCurrency,
                "): ",
                calculation.exchange_rate.toFixed(6)))),
        react_1.default.createElement("div", { className: "final-price-section" },
            react_1.default.createElement("label", null, "Final Price:"),
            react_1.default.createElement("span", { className: "final-price-value" }, formatPrice(calculation.final_price, selectedCurrency))),
        react_1.default.createElement("div", { className: "currency-selector-section" },
            react_1.default.createElement("label", { htmlFor: "currency-select" }, "Display in Currency:"),
            react_1.default.createElement("select", { id: "currency-select", value: selectedCurrency, onChange: (e) => handleCurrencyChange(e.target.value), className: "currency-select" }, Object.keys(CURRENCY_FORMATS).map((code) => (react_1.default.createElement("option", { key: code, value: code }, code)))))));
};
exports.PriceDisplay = PriceDisplay;
exports.default = exports.PriceDisplay;
//# sourceMappingURL=PriceDisplay.js.map
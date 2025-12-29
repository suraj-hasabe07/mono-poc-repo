/**
 * Utility functions available in expression evaluation context
 */

import { ExpressionUtils } from '../types';

/**
 * Implementation of utility functions for expression evaluation
 */
export const expressionUtils: ExpressionUtils = {
  /**
   * Check if a value is empty (null, undefined, empty string, empty array, empty object)
   */
  isEmpty(value: unknown): boolean {
    if (value === null || value === undefined) {
      return true;
    }
    if (typeof value === 'string') {
      return value.trim().length === 0;
    }
    if (Array.isArray(value)) {
      return value.length === 0;
    }
    if (typeof value === 'object') {
      return Object.keys(value).length === 0;
    }
    return false;
  },

  /**
   * Check if a string is a valid email address
   */
  isEmail(value: string): boolean {
    if (typeof value !== 'string') {
      return false;
    }
    // RFC 5322 compliant email regex (simplified)
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(value);
  },

  /**
   * Check if a string is a valid URL
   */
  isUrl(value: string): boolean {
    if (typeof value !== 'string') {
      return false;
    }
    try {
      new URL(value);
      return true;
    } catch {
      return false;
    }
  },

  /**
   * Check if a string matches a regular expression pattern
   */
  matches(value: string, pattern: RegExp): boolean {
    if (typeof value !== 'string') {
      return false;
    }
    return pattern.test(value);
  },

  /**
   * Check if a number is within a specified range (inclusive)
   */
  inRange(value: number, min: number, max: number): boolean {
    if (typeof value !== 'number' || isNaN(value)) {
      return false;
    }
    if (typeof min !== 'number' || typeof max !== 'number') {
      return false;
    }
    return value >= min && value <= max;
  },
};

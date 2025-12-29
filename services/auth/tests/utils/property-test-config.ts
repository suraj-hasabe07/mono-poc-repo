/**
 * Property-based testing configuration and utilities
 * Configures fast-check for consistent property testing across the User CRUD API
 */

import fc from 'fast-check';

/**
 * Standard configuration for property-based tests
 * Ensures consistent test execution with sufficient iterations
 */
export const propertyTestConfig: fc.Parameters<unknown> = {
  numRuns: 100,
  verbose: true,
  seed: 42, // For reproducible tests
  timeout: 5000,
  interruptAfterTimeLimit: 10000,
  markInterruptAsFailure: false
};

/**
 * Configuration for intensive property tests
 * Used for critical properties that need more thorough testing
 */
export const intensivePropertyTestConfig: fc.Parameters<unknown> = {
  ...propertyTestConfig,
  numRuns: 500,
  timeout: 10000
};

/**
 * Configuration for quick property tests
 * Used during development for faster feedback
 */
export const quickPropertyTestConfig: fc.Parameters<unknown> = {
  ...propertyTestConfig,
  numRuns: 50,
  timeout: 2000
};
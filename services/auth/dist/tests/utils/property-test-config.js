"use strict";
/**
 * Property-based testing configuration and utilities
 * Configures fast-check for consistent property testing across the User CRUD API
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.quickPropertyTestConfig = exports.intensivePropertyTestConfig = exports.propertyTestConfig = void 0;
/**
 * Standard configuration for property-based tests
 * Ensures consistent test execution with sufficient iterations
 */
exports.propertyTestConfig = {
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
exports.intensivePropertyTestConfig = {
    ...exports.propertyTestConfig,
    numRuns: 500,
    timeout: 10000
};
/**
 * Configuration for quick property tests
 * Used during development for faster feedback
 */
exports.quickPropertyTestConfig = {
    ...exports.propertyTestConfig,
    numRuns: 50,
    timeout: 2000
};
//# sourceMappingURL=property-test-config.js.map
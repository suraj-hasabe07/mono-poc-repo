/**
 * Property-based testing configuration and utilities
 * Configures fast-check for consistent property testing across the User CRUD API
 */
import fc from 'fast-check';
/**
 * Standard configuration for property-based tests
 * Ensures consistent test execution with sufficient iterations
 */
export declare const propertyTestConfig: fc.Parameters<unknown>;
/**
 * Configuration for intensive property tests
 * Used for critical properties that need more thorough testing
 */
export declare const intensivePropertyTestConfig: fc.Parameters<unknown>;
/**
 * Configuration for quick property tests
 * Used during development for faster feedback
 */
export declare const quickPropertyTestConfig: fc.Parameters<unknown>;
//# sourceMappingURL=property-test-config.d.ts.map
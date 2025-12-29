"use strict";
/**
 * Test setup and configuration
 * Global test utilities and setup for the User CRUD API tests
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testUtils = void 0;
const vitest_1 = require("vitest");
/**
 * Global test setup
 */
(0, vitest_1.beforeAll)(async () => {
    // Set test environment variables
    process.env.NODE_ENV = 'test';
    process.env.JWT_SECRET = 'test-secret-key-for-property-testing';
    // Suppress console logs during testing unless explicitly needed
    if (!process.env.VERBOSE_TESTS) {
        console.log = () => { };
        console.warn = () => { };
    }
});
/**
 * Global test cleanup
 */
(0, vitest_1.afterAll)(async () => {
    // Cleanup any global resources
});
/**
 * Setup before each test
 */
(0, vitest_1.beforeEach)(async () => {
    // Reset any global state before each test
});
/**
 * Cleanup after each test
 */
(0, vitest_1.afterEach)(async () => {
    // Cleanup any test-specific resources
});
/**
 * Test utilities
 */
exports.testUtils = {
    /**
     * Wait for a specified amount of time
     */
    wait: (ms) => new Promise(resolve => setTimeout(resolve, ms)),
    /**
     * Generate a random test string
     */
    randomString: (length = 10) => Math.random().toString(36).substring(2, 2 + length),
    /**
     * Create a test timestamp
     */
    testTimestamp: () => new Date('2023-12-10T10:30:00Z'),
    /**
     * Validate UUID format
     */
    isValidUuid: (uuid) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid),
    /**
     * Validate client_id format (for testing business logic)
     */
    isValidClientId: (clientId, role) => {
        // Basic validation - actual business logic will be implemented in service
        return clientId.length > 0 && clientId.includes('client');
    }
};
//# sourceMappingURL=setup.js.map
/**
 * Test setup and configuration
 * Global test utilities and setup for the User CRUD API tests
 */

import { beforeAll, afterAll, beforeEach, afterEach } from 'vitest';

/**
 * Global test setup
 */
beforeAll(async () => {
  // Set test environment variables
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-secret-key-for-property-testing';
  
  // Suppress console logs during testing unless explicitly needed
  if (!process.env.VERBOSE_TESTS) {
    console.log = () => {};
    console.warn = () => {};
  }
});

/**
 * Global test cleanup
 */
afterAll(async () => {
  // Cleanup any global resources
});

/**
 * Setup before each test
 */
beforeEach(async () => {
  // Reset any global state before each test
});

/**
 * Cleanup after each test
 */
afterEach(async () => {
  // Cleanup any test-specific resources
});

/**
 * Test utilities
 */
export const testUtils = {
  /**
   * Wait for a specified amount of time
   */
  wait: (ms: number): Promise<void> => 
    new Promise(resolve => setTimeout(resolve, ms)),

  /**
   * Generate a random test string
   */
  randomString: (length: number = 10): string => 
    Math.random().toString(36).substring(2, 2 + length),

  /**
   * Create a test timestamp
   */
  testTimestamp: (): Date => new Date('2023-12-10T10:30:00Z'),

  /**
   * Validate UUID format
   */
  isValidUuid: (uuid: string): boolean => 
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uuid),

  /**
   * Validate client_id format (for testing business logic)
   */
  isValidClientId: (clientId: string, role: string): boolean => {
    // Basic validation - actual business logic will be implemented in service
    return clientId.length > 0 && clientId.includes('client');
  }
};
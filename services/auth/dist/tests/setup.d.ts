/**
 * Test setup and configuration
 * Global test utilities and setup for the User CRUD API tests
 */
/**
 * Test utilities
 */
export declare const testUtils: {
    /**
     * Wait for a specified amount of time
     */
    wait: (ms: number) => Promise<void>;
    /**
     * Generate a random test string
     */
    randomString: (length?: number) => string;
    /**
     * Create a test timestamp
     */
    testTimestamp: () => Date;
    /**
     * Validate UUID format
     */
    isValidUuid: (uuid: string) => boolean;
    /**
     * Validate client_id format (for testing business logic)
     */
    isValidClientId: (clientId: string, role: string) => boolean;
};
//# sourceMappingURL=setup.d.ts.map
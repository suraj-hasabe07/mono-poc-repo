/**
 * Scenario Validation Script
 * Validates all positive, negative, and security test scenarios
 * Requirements: 8.1-8.13
 */
interface TestResult {
    scenario: string;
    description: string;
    passed: boolean;
    expectedStatus: number;
    actualStatus?: number;
    error?: string;
    response?: any;
}
interface ValidationResults {
    positive: TestResult[];
    negative: TestResult[];
    security: TestResult[];
    summary: {
        total: number;
        passed: number;
        failed: number;
        passRate: number;
    };
}
/**
 * Test scenario validator
 */
declare class ScenarioValidator {
    private app;
    private server;
    private baseUrl;
    private tokens;
    constructor();
    /**
     * Start test server
     */
    startServer(): Promise<void>;
    /**
     * Stop test server
     */
    stopServer(): Promise<void>;
    /**
     * Make HTTP request
     */
    private makeRequest;
    /**
     * Execute positive scenario tests (P-1 through P-5)
     */
    executePositiveTests(): Promise<TestResult[]>;
    /**
     * Execute negative validation scenario tests (N-1 through N-3)
     */
    executeNegativeTests(): Promise<TestResult[]>;
    /**
     * Execute security and access control scenario tests (S-1 through S-5)
     */
    executeSecurityTests(): Promise<TestResult[]>;
    /**
     * Run all scenario tests
     */
    runAllTests(): Promise<ValidationResults>;
    /**
     * Print test results
     */
    printResults(results: ValidationResults): void;
}
export { ScenarioValidator, ValidationResults, TestResult };
//# sourceMappingURL=scenario-validation.d.ts.map
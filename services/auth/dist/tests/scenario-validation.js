"use strict";
/**
 * Scenario Validation Script
 * Validates all positive, negative, and security test scenarios
 * Requirements: 8.1-8.13
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScenarioValidator = void 0;
const index_1 = require("../src/index");
const test_token_generator_1 = require("./utils/test-token-generator");
/**
 * Test scenario validator
 */
class ScenarioValidator {
    app;
    server = null;
    baseUrl = 'http://localhost:3001';
    tokens;
    constructor() {
        this.app = (0, index_1.createApp)();
        this.tokens = (0, test_token_generator_1.generateTestTokens)();
    }
    /**
     * Start test server
     */
    async startServer() {
        return new Promise((resolve, reject) => {
            this.server = this.app.listen(3001, () => {
                console.log('🚀 Test server started on port 3001');
                resolve();
            });
            this.server.on('error', (error) => {
                reject(error);
            });
        });
    }
    /**
     * Stop test server
     */
    async stopServer() {
        if (this.server) {
            return new Promise((resolve) => {
                this.server.close(() => {
                    console.log('🛑 Test server stopped');
                    resolve();
                });
            });
        }
    }
    /**
     * Make HTTP request
     */
    async makeRequest(method, path, options = {}) {
        const url = `${this.baseUrl}${path}`;
        try {
            const response = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    ...options.headers
                },
                body: options.body ? JSON.stringify(options.body) : undefined
            });
            let data;
            try {
                data = await response.json();
            }
            catch {
                data = await response.text();
            }
            return {
                status: response.status,
                data,
                headers: Object.fromEntries(response.headers.entries())
            };
        }
        catch (error) {
            throw new Error(`Request failed: ${error}`);
        }
    }
    /**
     * Execute positive scenario tests (P-1 through P-5)
     */
    async executePositiveTests() {
        console.log('🟢 Executing positive scenario tests...\n');
        const results = [];
        let createdUserId = null;
        // P-1: POST /users (ADMIN) → 201
        try {
            const response = await this.makeRequest('POST', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` },
                body: {
                    username: 'testuser_p1',
                    role: 'MANAGER',
                    status: 'ACTIVE'
                }
            });
            createdUserId = response.data?.id;
            results.push({
                scenario: 'P-1',
                description: 'POST /users (ADMIN) → 201',
                passed: response.status === 201 && response.data?.id && response.data?.username === 'testuser_p1',
                expectedStatus: 201,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'P-1',
                description: 'POST /users (ADMIN) → 201',
                passed: false,
                expectedStatus: 201,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // P-2: GET /users/{id} (ADMIN) → 200
        if (createdUserId) {
            try {
                const response = await this.makeRequest('GET', `/users/${createdUserId}`, {
                    headers: { Authorization: `Bearer ${this.tokens.admin}` }
                });
                results.push({
                    scenario: 'P-2',
                    description: 'GET /users/{id} (ADMIN) → 200',
                    passed: response.status === 200 && response.data?.id === createdUserId,
                    expectedStatus: 200,
                    actualStatus: response.status,
                    response: response.data
                });
            }
            catch (error) {
                results.push({
                    scenario: 'P-2',
                    description: 'GET /users/{id} (ADMIN) → 200',
                    passed: false,
                    expectedStatus: 200,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }
        else {
            results.push({
                scenario: 'P-2',
                description: 'GET /users/{id} (ADMIN) → 200',
                passed: false,
                expectedStatus: 200,
                error: 'No user ID from P-1 test'
            });
        }
        // P-3: GET /users (ADMIN) → 200
        try {
            const response = await this.makeRequest('GET', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` }
            });
            results.push({
                scenario: 'P-3',
                description: 'GET /users (ADMIN) → 200',
                passed: response.status === 200 && Array.isArray(response.data?.users),
                expectedStatus: 200,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'P-3',
                description: 'GET /users (ADMIN) → 200',
                passed: false,
                expectedStatus: 200,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // P-4: PUT /users/{id} (ADMIN) → 200
        if (createdUserId) {
            try {
                const response = await this.makeRequest('PUT', `/users/${createdUserId}`, {
                    headers: { Authorization: `Bearer ${this.tokens.admin}` },
                    body: {
                        username: 'testuser_p1_updated',
                        status: 'INACTIVE'
                    }
                });
                results.push({
                    scenario: 'P-4',
                    description: 'PUT /users/{id} (ADMIN) → 200',
                    passed: response.status === 200 && response.data?.username === 'testuser_p1_updated',
                    expectedStatus: 200,
                    actualStatus: response.status,
                    response: response.data
                });
            }
            catch (error) {
                results.push({
                    scenario: 'P-4',
                    description: 'PUT /users/{id} (ADMIN) → 200',
                    passed: false,
                    expectedStatus: 200,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }
        else {
            results.push({
                scenario: 'P-4',
                description: 'PUT /users/{id} (ADMIN) → 200',
                passed: false,
                expectedStatus: 200,
                error: 'No user ID from P-1 test'
            });
        }
        // P-5: DELETE /users/{id} (ADMIN) → 204 + GET returns 404
        if (createdUserId) {
            try {
                const deleteResponse = await this.makeRequest('DELETE', `/users/${createdUserId}`, {
                    headers: { Authorization: `Bearer ${this.tokens.admin}` }
                });
                let getResponse;
                try {
                    getResponse = await this.makeRequest('GET', `/users/${createdUserId}`, {
                        headers: { Authorization: `Bearer ${this.tokens.admin}` }
                    });
                }
                catch (error) {
                    // Expected to fail
                }
                results.push({
                    scenario: 'P-5',
                    description: 'DELETE /users/{id} (ADMIN) → 204 + GET returns 404',
                    passed: deleteResponse.status === 204 && (!getResponse || getResponse.status === 404),
                    expectedStatus: 204,
                    actualStatus: deleteResponse.status,
                    response: { delete: deleteResponse.data, get: getResponse?.data }
                });
            }
            catch (error) {
                results.push({
                    scenario: 'P-5',
                    description: 'DELETE /users/{id} (ADMIN) → 204 + GET returns 404',
                    passed: false,
                    expectedStatus: 204,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }
        else {
            results.push({
                scenario: 'P-5',
                description: 'DELETE /users/{id} (ADMIN) → 204 + GET returns 404',
                passed: false,
                expectedStatus: 204,
                error: 'No user ID from P-1 test'
            });
        }
        return results;
    }
    /**
     * Execute negative validation scenario tests (N-1 through N-3)
     */
    async executeNegativeTests() {
        console.log('🟡 Executing negative validation scenario tests...\n');
        const results = [];
        // N-1: POST missing username → 400
        try {
            const response = await this.makeRequest('POST', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` },
                body: {
                    role: 'MANAGER',
                    status: 'ACTIVE'
                }
            });
            results.push({
                scenario: 'N-1',
                description: 'POST missing username → 400',
                passed: response.status === 400,
                expectedStatus: 400,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'N-1',
                description: 'POST missing username → 400',
                passed: false,
                expectedStatus: 400,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // N-2: POST invalid role ("CEO") → 400
        try {
            const response = await this.makeRequest('POST', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` },
                body: {
                    username: 'testuser_n2',
                    role: 'CEO',
                    status: 'ACTIVE'
                }
            });
            results.push({
                scenario: 'N-2',
                description: 'POST invalid role ("CEO") → 400',
                passed: response.status === 400,
                expectedStatus: 400,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'N-2',
                description: 'POST invalid role ("CEO") → 400',
                passed: false,
                expectedStatus: 400,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // First create a user for N-3 test
        let testUserId = null;
        try {
            const createResponse = await this.makeRequest('POST', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` },
                body: {
                    username: 'testuser_n3',
                    role: 'EMPLOYEE',
                    status: 'ACTIVE'
                }
            });
            testUserId = createResponse.data?.id;
        }
        catch (error) {
            // Continue with test even if creation fails
        }
        // N-3: PUT attempt to modify ID → 400
        if (testUserId) {
            try {
                const response = await this.makeRequest('PUT', `/users/${testUserId}`, {
                    headers: { Authorization: `Bearer ${this.tokens.admin}` },
                    body: {
                        id: 'different-id',
                        username: 'testuser_n3_updated'
                    }
                });
                results.push({
                    scenario: 'N-3',
                    description: 'PUT attempt to modify ID → 400',
                    passed: response.status === 400,
                    expectedStatus: 400,
                    actualStatus: response.status,
                    response: response.data
                });
            }
            catch (error) {
                results.push({
                    scenario: 'N-3',
                    description: 'PUT attempt to modify ID → 400',
                    passed: false,
                    expectedStatus: 400,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }
        else {
            results.push({
                scenario: 'N-3',
                description: 'PUT attempt to modify ID → 400',
                passed: false,
                expectedStatus: 400,
                error: 'Could not create test user for N-3'
            });
        }
        return results;
    }
    /**
     * Execute security and access control scenario tests (S-1 through S-5)
     */
    async executeSecurityTests() {
        console.log('🔒 Executing security and access control scenario tests...\n');
        const results = [];
        // S-1: GET /users (MANAGER) → 403
        try {
            const response = await this.makeRequest('GET', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.manager}` }
            });
            results.push({
                scenario: 'S-1',
                description: 'GET /users (MANAGER) → 403',
                passed: response.status === 403,
                expectedStatus: 403,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'S-1',
                description: 'GET /users (MANAGER) → 403',
                passed: false,
                expectedStatus: 403,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // S-2: POST /users (EMPLOYEE) → 403
        try {
            const response = await this.makeRequest('POST', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.employee}` },
                body: {
                    username: 'testuser_s2',
                    role: 'MANAGER',
                    status: 'ACTIVE'
                }
            });
            results.push({
                scenario: 'S-2',
                description: 'POST /users (EMPLOYEE) → 403',
                passed: response.status === 403,
                expectedStatus: 403,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'S-2',
                description: 'POST /users (EMPLOYEE) → 403',
                passed: false,
                expectedStatus: 403,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // S-3: PUT /users/{id} non-existent → 404
        try {
            const response = await this.makeRequest('PUT', '/users/non-existent-id', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` },
                body: {
                    username: 'testuser_s3',
                    status: 'ACTIVE'
                }
            });
            results.push({
                scenario: 'S-3',
                description: 'PUT /users/{id} non-existent → 404',
                passed: response.status === 404,
                expectedStatus: 404,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'S-3',
                description: 'PUT /users/{id} non-existent → 404',
                passed: false,
                expectedStatus: 404,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // S-4: GET /users without token → 401
        try {
            const response = await this.makeRequest('GET', '/users');
            results.push({
                scenario: 'S-4',
                description: 'GET /users without token → 401',
                passed: response.status === 401,
                expectedStatus: 401,
                actualStatus: response.status,
                response: response.data
            });
        }
        catch (error) {
            results.push({
                scenario: 'S-4',
                description: 'GET /users without token → 401',
                passed: false,
                expectedStatus: 401,
                error: error instanceof Error ? error.message : String(error)
            });
        }
        // First create a user for S-5 test
        let testUserId = null;
        try {
            const createResponse = await this.makeRequest('POST', '/users', {
                headers: { Authorization: `Bearer ${this.tokens.admin}` },
                body: {
                    username: 'testuser_s5',
                    role: 'EMPLOYEE',
                    status: 'ACTIVE'
                }
            });
            testUserId = createResponse.data?.id;
        }
        catch (error) {
            // Continue with test even if creation fails
        }
        // S-5: PUT /users/{id} (MANAGER) → 403
        if (testUserId) {
            try {
                const response = await this.makeRequest('PUT', `/users/${testUserId}`, {
                    headers: { Authorization: `Bearer ${this.tokens.manager}` },
                    body: {
                        username: 'testuser_s5_updated',
                        status: 'INACTIVE'
                    }
                });
                results.push({
                    scenario: 'S-5',
                    description: 'PUT /users/{id} (MANAGER) → 403',
                    passed: response.status === 403,
                    expectedStatus: 403,
                    actualStatus: response.status,
                    response: response.data
                });
            }
            catch (error) {
                results.push({
                    scenario: 'S-5',
                    description: 'PUT /users/{id} (MANAGER) → 403',
                    passed: false,
                    expectedStatus: 403,
                    error: error instanceof Error ? error.message : String(error)
                });
            }
        }
        else {
            results.push({
                scenario: 'S-5',
                description: 'PUT /users/{id} (MANAGER) → 403',
                passed: false,
                expectedStatus: 403,
                error: 'Could not create test user for S-5'
            });
        }
        return results;
    }
    /**
     * Run all scenario tests
     */
    async runAllTests() {
        console.log('🚀 Starting scenario validation tests...\n');
        try {
            await this.startServer();
            const positive = await this.executePositiveTests();
            const negative = await this.executeNegativeTests();
            const security = await this.executeSecurityTests();
            const allResults = [...positive, ...negative, ...security];
            const passed = allResults.filter(r => r.passed).length;
            const total = allResults.length;
            const results = {
                positive,
                negative,
                security,
                summary: {
                    total,
                    passed,
                    failed: total - passed,
                    passRate: Math.round((passed / total) * 100)
                }
            };
            return results;
        }
        finally {
            await this.stopServer();
        }
    }
    /**
     * Print test results
     */
    printResults(results) {
        console.log('\n📊 Test Results Summary\n');
        console.log('='.repeat(50));
        // Print positive test results
        console.log('\n🟢 Positive Scenarios (P-1 to P-5):');
        results.positive.forEach(result => {
            const status = result.passed ? '✅' : '❌';
            console.log(`  ${status} ${result.scenario}: ${result.description}`);
            if (!result.passed) {
                console.log(`     Expected: ${result.expectedStatus}, Got: ${result.actualStatus || 'N/A'}`);
                if (result.error)
                    console.log(`     Error: ${result.error}`);
            }
        });
        // Print negative test results
        console.log('\n🟡 Negative Validation Scenarios (N-1 to N-3):');
        results.negative.forEach(result => {
            const status = result.passed ? '✅' : '❌';
            console.log(`  ${status} ${result.scenario}: ${result.description}`);
            if (!result.passed) {
                console.log(`     Expected: ${result.expectedStatus}, Got: ${result.actualStatus || 'N/A'}`);
                if (result.error)
                    console.log(`     Error: ${result.error}`);
            }
        });
        // Print security test results
        console.log('\n🔒 Security and Access Control Scenarios (S-1 to S-5):');
        results.security.forEach(result => {
            const status = result.passed ? '✅' : '❌';
            console.log(`  ${status} ${result.scenario}: ${result.description}`);
            if (!result.passed) {
                console.log(`     Expected: ${result.expectedStatus}, Got: ${result.actualStatus || 'N/A'}`);
                if (result.error)
                    console.log(`     Error: ${result.error}`);
            }
        });
        // Print summary
        console.log('\n' + '='.repeat(50));
        console.log(`📈 Overall Results: ${results.summary.passed}/${results.summary.total} tests passed (${results.summary.passRate}%)`);
        if (results.summary.passRate === 100) {
            console.log('🎉 All scenario tests passed! The User CRUD API is working correctly.');
        }
        else {
            console.log(`⚠️  ${results.summary.failed} test(s) failed. Please review the failures above.`);
        }
    }
}
exports.ScenarioValidator = ScenarioValidator;
/**
 * Main execution function
 */
async function main() {
    const validator = new ScenarioValidator();
    try {
        const results = await validator.runAllTests();
        validator.printResults(results);
        // Write results to file
        const fs = require('fs');
        const path = require('path');
        const resultsDir = path.join(__dirname, '..', 'test-results');
        if (!fs.existsSync(resultsDir)) {
            fs.mkdirSync(resultsDir, { recursive: true });
        }
        const resultsFile = path.join(resultsDir, 'scenario-validation-results.json');
        fs.writeFileSync(resultsFile, JSON.stringify(results, null, 2));
        console.log(`\n📄 Detailed results saved to: ${resultsFile}`);
        process.exit(results.summary.passRate === 100 ? 0 : 1);
    }
    catch (error) {
        console.error('💥 Scenario validation failed:', error);
        process.exit(1);
    }
}
// Run if called directly
if (require.main === module) {
    main();
}
//# sourceMappingURL=scenario-validation.js.map
"use strict";
/**
 * Token Scenarios Validation Script
 * Demonstrates that the test token generation utility works correctly for all requirements
 * This script can be run to validate token generation without requiring a full test environment
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.decodeTestToken = exports.PreGeneratedTestTokens = exports.TestTokenScenarios = exports.generateTokenWithInvalidRole = exports.generateTokenWithMissingClaims = exports.generateInvalidSignatureToken = exports.generateExpiredToken = exports.generateTokenForRole = exports.generateEmployeeToken = exports.generateManagerToken = exports.generateAdminToken = void 0;
exports.validateTokenGeneration = validateTokenGeneration;
exports.printValidationResults = printValidationResults;
exports.runTokenValidation = runTokenValidation;
const test_token_generator_1 = require("../utils/test-token-generator");
Object.defineProperty(exports, "generateAdminToken", { enumerable: true, get: function () { return test_token_generator_1.generateAdminToken; } });
Object.defineProperty(exports, "generateManagerToken", { enumerable: true, get: function () { return test_token_generator_1.generateManagerToken; } });
Object.defineProperty(exports, "generateEmployeeToken", { enumerable: true, get: function () { return test_token_generator_1.generateEmployeeToken; } });
Object.defineProperty(exports, "generateTokenForRole", { enumerable: true, get: function () { return test_token_generator_1.generateTokenForRole; } });
Object.defineProperty(exports, "generateExpiredToken", { enumerable: true, get: function () { return test_token_generator_1.generateExpiredToken; } });
Object.defineProperty(exports, "generateInvalidSignatureToken", { enumerable: true, get: function () { return test_token_generator_1.generateInvalidSignatureToken; } });
Object.defineProperty(exports, "generateTokenWithMissingClaims", { enumerable: true, get: function () { return test_token_generator_1.generateTokenWithMissingClaims; } });
Object.defineProperty(exports, "generateTokenWithInvalidRole", { enumerable: true, get: function () { return test_token_generator_1.generateTokenWithInvalidRole; } });
Object.defineProperty(exports, "TestTokenScenarios", { enumerable: true, get: function () { return test_token_generator_1.TestTokenScenarios; } });
Object.defineProperty(exports, "PreGeneratedTestTokens", { enumerable: true, get: function () { return test_token_generator_1.PreGeneratedTestTokens; } });
Object.defineProperty(exports, "decodeTestToken", { enumerable: true, get: function () { return test_token_generator_1.decodeTestToken; } });
const User_1 = require("../../src/models/User");
/**
 * Validate token generation utility
 */
function validateTokenGeneration() {
    const results = [];
    // Requirement 5.1: Generate valid JWT tokens for ADMIN role with proper claims and signatures
    try {
        const adminToken = (0, test_token_generator_1.generateAdminToken)();
        const decoded = (0, test_token_generator_1.decodeTestToken)(adminToken);
        results.push({
            scenario: 'Generate ADMIN token',
            requirement: '5.1',
            success: decoded !== null && decoded.role === User_1.UserRole.ADMIN && decoded.id !== undefined && decoded.client_id !== undefined,
            details: decoded ? `Generated token with role: ${decoded.role}, id: ${decoded.id}, client_id: ${decoded.client_id}` : 'Failed to decode token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate ADMIN token',
            requirement: '5.1',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    // Requirement 5.2: Generate valid JWT tokens for MANAGER role with proper claims and signatures
    try {
        const managerToken = (0, test_token_generator_1.generateManagerToken)();
        const decoded = (0, test_token_generator_1.decodeTestToken)(managerToken);
        results.push({
            scenario: 'Generate MANAGER token',
            requirement: '5.2',
            success: decoded !== null && decoded.role === User_1.UserRole.MANAGER && decoded.id !== undefined && decoded.client_id !== undefined,
            details: decoded ? `Generated token with role: ${decoded.role}, id: ${decoded.id}, client_id: ${decoded.client_id}` : 'Failed to decode token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate MANAGER token',
            requirement: '5.2',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    // Requirement 5.3: Generate valid JWT tokens for EMPLOYEE role with proper claims and signatures
    try {
        const employeeToken = (0, test_token_generator_1.generateEmployeeToken)();
        const decoded = (0, test_token_generator_1.decodeTestToken)(employeeToken);
        results.push({
            scenario: 'Generate EMPLOYEE token',
            requirement: '5.3',
            success: decoded !== null && decoded.role === User_1.UserRole.EMPLOYEE && decoded.id !== undefined && decoded.client_id !== undefined,
            details: decoded ? `Generated token with role: ${decoded.role}, id: ${decoded.id}, client_id: ${decoded.client_id}` : 'Failed to decode token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate EMPLOYEE token',
            requirement: '5.3',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    // Requirement 5.4: Create tokens for testing various scenarios
    try {
        // Test expired token generation
        const expiredToken = (0, test_token_generator_1.generateExpiredToken)(User_1.UserRole.ADMIN);
        const expiredDecoded = (0, test_token_generator_1.getTokenPayloadUnsafe)(expiredToken);
        const isExpired = expiredDecoded && expiredDecoded.exp && expiredDecoded.exp < Math.floor(Date.now() / 1000);
        results.push({
            scenario: 'Generate expired token',
            requirement: '5.4',
            success: isExpired === true,
            details: expiredDecoded ? `Generated expired token with exp: ${expiredDecoded.exp}, current time: ${Math.floor(Date.now() / 1000)}` : 'Failed to decode expired token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate expired token',
            requirement: '5.4',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    try {
        // Test invalid signature token generation
        const invalidToken = (0, test_token_generator_1.generateInvalidSignatureToken)(User_1.UserRole.ADMIN);
        const validDecoded = (0, test_token_generator_1.decodeTestToken)(invalidToken); // Should fail with wrong secret
        const unsafeDecoded = (0, test_token_generator_1.getTokenPayloadUnsafe)(invalidToken); // Should succeed without verification
        results.push({
            scenario: 'Generate invalid signature token',
            requirement: '5.4',
            success: validDecoded === null && unsafeDecoded !== null,
            details: `Valid decode: ${validDecoded !== null}, Unsafe decode: ${unsafeDecoded !== null}`
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate invalid signature token',
            requirement: '5.4',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    try {
        // Test token with missing claims
        const missingRoleToken = (0, test_token_generator_1.generateTokenWithMissingClaims)('role');
        const decoded = (0, test_token_generator_1.getTokenPayloadUnsafe)(missingRoleToken);
        results.push({
            scenario: 'Generate token with missing role claim',
            requirement: '5.4',
            success: decoded !== null && decoded.role === undefined,
            details: decoded ? `Token missing role claim: ${decoded.role === undefined}` : 'Failed to decode token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate token with missing role claim',
            requirement: '5.4',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    try {
        // Test token with invalid role
        const invalidRoleToken = (0, test_token_generator_1.generateTokenWithInvalidRole)();
        const decoded = (0, test_token_generator_1.getTokenPayloadUnsafe)(invalidRoleToken);
        results.push({
            scenario: 'Generate token with invalid role',
            requirement: '5.4',
            success: decoded !== null && decoded.role === 'INVALID_ROLE',
            details: decoded ? `Token with invalid role: ${decoded.role}` : 'Failed to decode token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Generate token with invalid role',
            requirement: '5.4',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    // Test pre-generated tokens
    try {
        const preGenAdminDecoded = (0, test_token_generator_1.decodeTestToken)(test_token_generator_1.PreGeneratedTestTokens.ADMIN_TOKEN);
        results.push({
            scenario: 'Pre-generated ADMIN token',
            requirement: '5.4',
            success: preGenAdminDecoded !== null && preGenAdminDecoded.role === User_1.UserRole.ADMIN,
            details: preGenAdminDecoded ? `Pre-generated token with role: ${preGenAdminDecoded.role}` : 'Failed to decode pre-generated token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'Pre-generated ADMIN token',
            requirement: '5.4',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    // Test token scenarios utility
    try {
        const validAdminFromScenarios = test_token_generator_1.TestTokenScenarios.validAdmin();
        const decoded = (0, test_token_generator_1.decodeTestToken)(validAdminFromScenarios);
        results.push({
            scenario: 'TestTokenScenarios utility',
            requirement: '5.4',
            success: decoded !== null && decoded.role === User_1.UserRole.ADMIN,
            details: decoded ? `Scenarios utility generated token with role: ${decoded.role}` : 'Failed to decode scenarios token'
        });
    }
    catch (error) {
        results.push({
            scenario: 'TestTokenScenarios utility',
            requirement: '5.4',
            success: false,
            details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
        });
    }
    return results;
}
/**
 * Print validation results
 */
function printValidationResults(results) {
    console.log('\n=== Token Generation Utility Validation Results ===\n');
    let successCount = 0;
    let totalCount = results.length;
    results.forEach((result, index) => {
        const status = result.success ? '✅ PASS' : '❌ FAIL';
        console.log(`${index + 1}. [Req ${result.requirement}] ${result.scenario}: ${status}`);
        console.log(`   Details: ${result.details}\n`);
        if (result.success) {
            successCount++;
        }
    });
    console.log(`=== Summary: ${successCount}/${totalCount} tests passed ===\n`);
    if (successCount === totalCount) {
        console.log('🎉 All token generation scenarios are working correctly!');
        console.log('✅ Requirements 5.1, 5.2, 5.3, 5.4 are satisfied.');
    }
    else {
        console.log('⚠️  Some token generation scenarios failed. Please review the implementation.');
    }
}
/**
 * Main validation function
 */
function runTokenValidation() {
    try {
        const results = validateTokenGeneration();
        printValidationResults(results);
        return results.every(r => r.success);
    }
    catch (error) {
        console.error('❌ Validation failed with error:', error);
        return false;
    }
}
//# sourceMappingURL=token-scenarios-validation.js.map
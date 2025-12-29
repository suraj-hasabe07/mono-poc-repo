/**
 * Token Scenarios Validation Script
 * Demonstrates that the test token generation utility works correctly for all requirements
 * This script can be run to validate token generation without requiring a full test environment
 */

import {
  generateAdminToken,
  generateManagerToken,
  generateEmployeeToken,
  generateTokenForRole,
  generateExpiredToken,
  generateInvalidSignatureToken,
  generateTokenWithMissingClaims,
  generateTokenWithInvalidRole,
  TestTokenScenarios,
  PreGeneratedTestTokens,
  decodeTestToken,
  getTokenPayloadUnsafe
} from '../utils/test-token-generator';
import { UserRole } from '../../src/models/User';

/**
 * Validation results interface
 */
interface ValidationResult {
  scenario: string;
  requirement: string;
  success: boolean;
  details: string;
}

/**
 * Validate token generation utility
 */
export function validateTokenGeneration(): ValidationResult[] {
  const results: ValidationResult[] = [];

  // Requirement 5.1: Generate valid JWT tokens for ADMIN role with proper claims and signatures
  try {
    const adminToken = generateAdminToken();
    const decoded = decodeTestToken(adminToken);
    
    results.push({
      scenario: 'Generate ADMIN token',
      requirement: '5.1',
      success: decoded !== null && decoded.role === UserRole.ADMIN && decoded.id !== undefined && decoded.client_id !== undefined,
      details: decoded ? `Generated token with role: ${decoded.role}, id: ${decoded.id}, client_id: ${decoded.client_id}` : 'Failed to decode token'
    });
  } catch (error) {
    results.push({
      scenario: 'Generate ADMIN token',
      requirement: '5.1',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  // Requirement 5.2: Generate valid JWT tokens for MANAGER role with proper claims and signatures
  try {
    const managerToken = generateManagerToken();
    const decoded = decodeTestToken(managerToken);
    
    results.push({
      scenario: 'Generate MANAGER token',
      requirement: '5.2',
      success: decoded !== null && decoded.role === UserRole.MANAGER && decoded.id !== undefined && decoded.client_id !== undefined,
      details: decoded ? `Generated token with role: ${decoded.role}, id: ${decoded.id}, client_id: ${decoded.client_id}` : 'Failed to decode token'
    });
  } catch (error) {
    results.push({
      scenario: 'Generate MANAGER token',
      requirement: '5.2',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  // Requirement 5.3: Generate valid JWT tokens for EMPLOYEE role with proper claims and signatures
  try {
    const employeeToken = generateEmployeeToken();
    const decoded = decodeTestToken(employeeToken);
    
    results.push({
      scenario: 'Generate EMPLOYEE token',
      requirement: '5.3',
      success: decoded !== null && decoded.role === UserRole.EMPLOYEE && decoded.id !== undefined && decoded.client_id !== undefined,
      details: decoded ? `Generated token with role: ${decoded.role}, id: ${decoded.id}, client_id: ${decoded.client_id}` : 'Failed to decode token'
    });
  } catch (error) {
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
    const expiredToken = generateExpiredToken(UserRole.ADMIN);
    const expiredDecoded = getTokenPayloadUnsafe(expiredToken);
    const isExpired = expiredDecoded && expiredDecoded.exp && expiredDecoded.exp < Math.floor(Date.now() / 1000);
    
    results.push({
      scenario: 'Generate expired token',
      requirement: '5.4',
      success: isExpired === true,
      details: expiredDecoded ? `Generated expired token with exp: ${expiredDecoded.exp}, current time: ${Math.floor(Date.now() / 1000)}` : 'Failed to decode expired token'
    });
  } catch (error) {
    results.push({
      scenario: 'Generate expired token',
      requirement: '5.4',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  try {
    // Test invalid signature token generation
    const invalidToken = generateInvalidSignatureToken(UserRole.ADMIN);
    const validDecoded = decodeTestToken(invalidToken); // Should fail with wrong secret
    const unsafeDecoded = getTokenPayloadUnsafe(invalidToken); // Should succeed without verification
    
    results.push({
      scenario: 'Generate invalid signature token',
      requirement: '5.4',
      success: validDecoded === null && unsafeDecoded !== null,
      details: `Valid decode: ${validDecoded !== null}, Unsafe decode: ${unsafeDecoded !== null}`
    });
  } catch (error) {
    results.push({
      scenario: 'Generate invalid signature token',
      requirement: '5.4',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  try {
    // Test token with missing claims
    const missingRoleToken = generateTokenWithMissingClaims('role');
    const decoded = getTokenPayloadUnsafe(missingRoleToken);
    
    results.push({
      scenario: 'Generate token with missing role claim',
      requirement: '5.4',
      success: decoded !== null && decoded.role === undefined,
      details: decoded ? `Token missing role claim: ${decoded.role === undefined}` : 'Failed to decode token'
    });
  } catch (error) {
    results.push({
      scenario: 'Generate token with missing role claim',
      requirement: '5.4',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  try {
    // Test token with invalid role
    const invalidRoleToken = generateTokenWithInvalidRole();
    const decoded = getTokenPayloadUnsafe(invalidRoleToken);
    
    results.push({
      scenario: 'Generate token with invalid role',
      requirement: '5.4',
      success: decoded !== null && decoded.role === 'INVALID_ROLE',
      details: decoded ? `Token with invalid role: ${decoded.role}` : 'Failed to decode token'
    });
  } catch (error) {
    results.push({
      scenario: 'Generate token with invalid role',
      requirement: '5.4',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  // Test pre-generated tokens
  try {
    const preGenAdminDecoded = decodeTestToken(PreGeneratedTestTokens.ADMIN_TOKEN);
    
    results.push({
      scenario: 'Pre-generated ADMIN token',
      requirement: '5.4',
      success: preGenAdminDecoded !== null && preGenAdminDecoded.role === UserRole.ADMIN,
      details: preGenAdminDecoded ? `Pre-generated token with role: ${preGenAdminDecoded.role}` : 'Failed to decode pre-generated token'
    });
  } catch (error) {
    results.push({
      scenario: 'Pre-generated ADMIN token',
      requirement: '5.4',
      success: false,
      details: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    });
  }

  // Test token scenarios utility
  try {
    const validAdminFromScenarios = TestTokenScenarios.validAdmin();
    const decoded = decodeTestToken(validAdminFromScenarios);
    
    results.push({
      scenario: 'TestTokenScenarios utility',
      requirement: '5.4',
      success: decoded !== null && decoded.role === UserRole.ADMIN,
      details: decoded ? `Scenarios utility generated token with role: ${decoded.role}` : 'Failed to decode scenarios token'
    });
  } catch (error) {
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
export function printValidationResults(results: ValidationResult[]): void {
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
  } else {
    console.log('⚠️  Some token generation scenarios failed. Please review the implementation.');
  }
}

/**
 * Main validation function
 */
export function runTokenValidation(): boolean {
  try {
    const results = validateTokenGeneration();
    printValidationResults(results);
    return results.every(r => r.success);
  } catch (error) {
    console.error('❌ Validation failed with error:', error);
    return false;
  }
}

// Export for use in tests
export {
  generateAdminToken,
  generateManagerToken,
  generateEmployeeToken,
  generateTokenForRole,
  generateExpiredToken,
  generateInvalidSignatureToken,
  generateTokenWithMissingClaims,
  generateTokenWithInvalidRole,
  TestTokenScenarios,
  PreGeneratedTestTokens,
  decodeTestToken
};
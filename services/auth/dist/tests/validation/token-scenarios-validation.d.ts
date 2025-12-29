/**
 * Token Scenarios Validation Script
 * Demonstrates that the test token generation utility works correctly for all requirements
 * This script can be run to validate token generation without requiring a full test environment
 */
import { generateAdminToken, generateManagerToken, generateEmployeeToken, generateTokenForRole, generateExpiredToken, generateInvalidSignatureToken, generateTokenWithMissingClaims, generateTokenWithInvalidRole, TestTokenScenarios, PreGeneratedTestTokens, decodeTestToken } from '../utils/test-token-generator';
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
export declare function validateTokenGeneration(): ValidationResult[];
/**
 * Print validation results
 */
export declare function printValidationResults(results: ValidationResult[]): void;
/**
 * Main validation function
 */
export declare function runTokenValidation(): boolean;
export { generateAdminToken, generateManagerToken, generateEmployeeToken, generateTokenForRole, generateExpiredToken, generateInvalidSignatureToken, generateTokenWithMissingClaims, generateTokenWithInvalidRole, TestTokenScenarios, PreGeneratedTestTokens, decodeTestToken };
//# sourceMappingURL=token-scenarios-validation.d.ts.map
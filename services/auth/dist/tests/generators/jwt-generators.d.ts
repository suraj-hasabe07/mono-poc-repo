/**
 * JWT token generators for property-based testing
 * Generates valid and invalid JWT tokens for authentication testing
 */
import fc from 'fast-check';
import { UserRole } from '../../src/models/User';
export declare const TEST_JWT_SECRET = "test-secret-key-for-property-testing";
/**
 * Generate valid JWT payload
 */
export declare const validJwtPayloadGenerator: () => fc.Arbitrary<any>;
/**
 * Generate expired JWT payload
 */
export declare const expiredJwtPayloadGenerator: () => fc.Arbitrary<any>;
/**
 * Generate valid ADMIN JWT token
 */
export declare const validAdminTokenGenerator: () => fc.Arbitrary<string>;
/**
 * Generate valid MANAGER JWT token
 */
export declare const validManagerTokenGenerator: () => fc.Arbitrary<string>;
/**
 * Generate valid EMPLOYEE JWT token
 */
export declare const validEmployeeTokenGenerator: () => fc.Arbitrary<string>;
/**
 * Generate non-ADMIN JWT tokens (MANAGER or EMPLOYEE)
 */
export declare const validNonAdminTokenGenerator: () => fc.Arbitrary<string>;
/**
 * Generate expired JWT tokens
 */
export declare const expiredTokenGenerator: () => fc.Arbitrary<string>;
/**
 * Generate invalid JWT tokens for negative testing
 */
export declare const invalidTokenGenerator: () => fc.Arbitrary<string>;
/**
 * Generate malformed Authorization headers
 */
export declare const malformedAuthHeaderGenerator: () => fc.Arbitrary<string>;
/**
 * Utility function to create test JWT tokens with specific roles
 */
export declare const createTestToken: (role: UserRole, expiresIn?: string) => string;
/**
 * Utility function to create expired test JWT token
 */
export declare const createExpiredTestToken: (role: UserRole) => string;
//# sourceMappingURL=jwt-generators.d.ts.map
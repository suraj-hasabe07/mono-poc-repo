/**
 * Test JWT Token Generation Utility
 * Provides easy-to-use functions for generating JWT tokens for testing various scenarios
 * Requirements: 5.1, 5.2, 5.3, 5.4
 */
import { UserRole } from '../../src/models/User';
export declare const TEST_JWT_SECRET = "test-secret-key-for-property-testing";
/**
 * JWT payload interface for test tokens
 */
export interface TestJwtPayload {
    id: string;
    role: UserRole;
    client_id: string;
    exp?: number;
    iat?: number;
}
/**
 * Test token generation options
 */
export interface TokenGenerationOptions {
    expiresIn?: string | number;
    userId?: string;
    clientId?: string;
    customClaims?: Record<string, any>;
}
/**
 * Generate valid JWT token for ADMIN role
 * Requirement 5.1: Generate valid JWT tokens for ADMIN role with proper claims and signatures
 */
export declare const generateAdminToken: (options?: TokenGenerationOptions) => string;
/**
 * Generate valid JWT token for MANAGER role
 * Requirement 5.2: Generate valid JWT tokens for MANAGER role with proper claims and signatures
 */
export declare const generateManagerToken: (options?: TokenGenerationOptions) => string;
/**
 * Generate valid JWT token for EMPLOYEE role
 * Requirement 5.3: Generate valid JWT tokens for EMPLOYEE role with proper claims and signatures
 */
export declare const generateEmployeeToken: (options?: TokenGenerationOptions) => string;
/**
 * Generate JWT token for any role
 * Requirement 5.4: Create tokens for testing various scenarios
 */
export declare const generateTokenForRole: (role: UserRole, options?: TokenGenerationOptions) => string;
/**
 * Generate expired JWT token for any role
 * Requirement 5.4: Create tokens for testing various scenarios (expired tokens)
 */
export declare const generateExpiredToken: (role: UserRole, options?: TokenGenerationOptions) => string;
/**
 * Generate JWT token with invalid signature
 * Requirement 5.4: Create tokens for testing various scenarios (invalid tokens)
 */
export declare const generateInvalidSignatureToken: (role: UserRole, options?: TokenGenerationOptions) => string;
/**
 * Generate JWT token with missing required claims
 * Requirement 5.4: Create tokens for testing various scenarios (malformed tokens)
 */
export declare const generateTokenWithMissingClaims: (missingClaim: "id" | "role" | "client_id") => string;
/**
 * Generate JWT token with invalid role
 * Requirement 5.4: Create tokens for testing various scenarios (invalid role)
 */
export declare const generateTokenWithInvalidRole: (options?: TokenGenerationOptions) => string;
/**
 * Test token scenarios for comprehensive testing
 * Requirement 5.4: Create tokens for testing various scenarios
 */
export declare const TestTokenScenarios: {
    validAdmin: () => string;
    validManager: () => string;
    validEmployee: () => string;
    expiredAdmin: () => string;
    expiredManager: () => string;
    expiredEmployee: () => string;
    invalidSignatureAdmin: () => string;
    invalidSignatureManager: () => string;
    invalidSignatureEmployee: () => string;
    missingId: () => string;
    missingRole: () => string;
    missingClientId: () => string;
    invalidRole: () => string;
    emptyToken: () => string;
    invalidFormat: () => string;
    randomString: () => string;
    validAuthHeader: (role: UserRole) => string;
    invalidAuthHeader: () => string;
    malformedAuthHeader: () => string;
    wrongCaseAuthHeader: (role: UserRole) => string;
};
/**
 * Utility function to decode test token payload (for verification)
 */
export declare const decodeTestToken: (token: string) => TestJwtPayload | null;
/**
 * Utility function to get token payload without verification (for testing malformed tokens)
 */
export declare const getTokenPayloadUnsafe: (token: string) => any;
/**
 * Pre-generated test tokens for consistent testing
 * These tokens have fixed values for reproducible tests
 */
export declare const PreGeneratedTestTokens: {
    ADMIN_TOKEN: string;
    MANAGER_TOKEN: string;
    EMPLOYEE_TOKEN: string;
    EXPIRED_ADMIN_TOKEN: string;
    EXPIRED_MANAGER_TOKEN: string;
    EXPIRED_EMPLOYEE_TOKEN: string;
    INVALID_SIGNATURE_TOKEN: string;
    MISSING_ROLE_TOKEN: string;
    INVALID_ROLE_TOKEN: string;
};
//# sourceMappingURL=test-token-generator.d.ts.map
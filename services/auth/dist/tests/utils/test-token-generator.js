"use strict";
/**
 * Test JWT Token Generation Utility
 * Provides easy-to-use functions for generating JWT tokens for testing various scenarios
 * Requirements: 5.1, 5.2, 5.3, 5.4
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PreGeneratedTestTokens = exports.getTokenPayloadUnsafe = exports.decodeTestToken = exports.TestTokenScenarios = exports.generateTokenWithInvalidRole = exports.generateTokenWithMissingClaims = exports.generateInvalidSignatureToken = exports.generateExpiredToken = exports.generateTokenForRole = exports.generateEmployeeToken = exports.generateManagerToken = exports.generateAdminToken = exports.TEST_JWT_SECRET = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = require("../../src/models/User");
// Test JWT secret (for testing only)
exports.TEST_JWT_SECRET = 'test-secret-key-for-property-testing';
/**
 * Generate valid JWT token for ADMIN role
 * Requirement 5.1: Generate valid JWT tokens for ADMIN role with proper claims and signatures
 */
const generateAdminToken = (options = {}) => {
    const payload = {
        id: options.userId || '123e4567-e89b-12d3-a456-426614174000',
        role: User_1.UserRole.ADMIN,
        client_id: options.clientId || 'client_admin',
        ...options.customClaims
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET, {
        expiresIn: options.expiresIn || '1h'
    });
};
exports.generateAdminToken = generateAdminToken;
/**
 * Generate valid JWT token for MANAGER role
 * Requirement 5.2: Generate valid JWT tokens for MANAGER role with proper claims and signatures
 */
const generateManagerToken = (options = {}) => {
    const payload = {
        id: options.userId || '223e4567-e89b-12d3-a456-426614174001',
        role: User_1.UserRole.MANAGER,
        client_id: options.clientId || 'client_manager',
        ...options.customClaims
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET, {
        expiresIn: options.expiresIn || '1h'
    });
};
exports.generateManagerToken = generateManagerToken;
/**
 * Generate valid JWT token for EMPLOYEE role
 * Requirement 5.3: Generate valid JWT tokens for EMPLOYEE role with proper claims and signatures
 */
const generateEmployeeToken = (options = {}) => {
    const payload = {
        id: options.userId || '323e4567-e89b-12d3-a456-426614174002',
        role: User_1.UserRole.EMPLOYEE,
        client_id: options.clientId || 'client_employee',
        ...options.customClaims
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET, {
        expiresIn: options.expiresIn || '1h'
    });
};
exports.generateEmployeeToken = generateEmployeeToken;
/**
 * Generate JWT token for any role
 * Requirement 5.4: Create tokens for testing various scenarios
 */
const generateTokenForRole = (role, options = {}) => {
    switch (role) {
        case User_1.UserRole.ADMIN:
            return (0, exports.generateAdminToken)(options);
        case User_1.UserRole.MANAGER:
            return (0, exports.generateManagerToken)(options);
        case User_1.UserRole.EMPLOYEE:
            return (0, exports.generateEmployeeToken)(options);
        default:
            throw new Error(`Unsupported role: ${role}`);
    }
};
exports.generateTokenForRole = generateTokenForRole;
/**
 * Generate expired JWT token for any role
 * Requirement 5.4: Create tokens for testing various scenarios (expired tokens)
 */
const generateExpiredToken = (role, options = {}) => {
    const payload = {
        id: options.userId || `expired-${role.toLowerCase()}-user`,
        role,
        client_id: options.clientId || `client_${role.toLowerCase()}`,
        exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
        iat: Math.floor(Date.now() / 1000) - 7200, // Issued 2 hours ago
        ...options.customClaims
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET);
};
exports.generateExpiredToken = generateExpiredToken;
/**
 * Generate JWT token with invalid signature
 * Requirement 5.4: Create tokens for testing various scenarios (invalid tokens)
 */
const generateInvalidSignatureToken = (role, options = {}) => {
    const payload = {
        id: options.userId || `invalid-${role.toLowerCase()}-user`,
        role,
        client_id: options.clientId || `client_${role.toLowerCase()}`,
        ...options.customClaims
    };
    // Sign with wrong secret to create invalid signature
    return jsonwebtoken_1.default.sign(payload, 'wrong-secret-key', {
        expiresIn: options.expiresIn || '1h'
    });
};
exports.generateInvalidSignatureToken = generateInvalidSignatureToken;
/**
 * Generate JWT token with missing required claims
 * Requirement 5.4: Create tokens for testing various scenarios (malformed tokens)
 */
const generateTokenWithMissingClaims = (missingClaim) => {
    const basePayload = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        role: User_1.UserRole.ADMIN,
        client_id: 'client_admin'
    };
    // Remove the specified claim
    delete basePayload[missingClaim];
    return jsonwebtoken_1.default.sign(basePayload, exports.TEST_JWT_SECRET, { expiresIn: '1h' });
};
exports.generateTokenWithMissingClaims = generateTokenWithMissingClaims;
/**
 * Generate JWT token with invalid role
 * Requirement 5.4: Create tokens for testing various scenarios (invalid role)
 */
const generateTokenWithInvalidRole = (options = {}) => {
    const payload = {
        id: options.userId || '123e4567-e89b-12d3-a456-426614174000',
        role: 'INVALID_ROLE', // Invalid role not in UserRole enum
        client_id: options.clientId || 'client_invalid',
        ...options.customClaims
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET, {
        expiresIn: options.expiresIn || '1h'
    });
};
exports.generateTokenWithInvalidRole = generateTokenWithInvalidRole;
/**
 * Test token scenarios for comprehensive testing
 * Requirement 5.4: Create tokens for testing various scenarios
 */
exports.TestTokenScenarios = {
    // Valid tokens for each role
    validAdmin: () => (0, exports.generateAdminToken)(),
    validManager: () => (0, exports.generateManagerToken)(),
    validEmployee: () => (0, exports.generateEmployeeToken)(),
    // Expired tokens
    expiredAdmin: () => (0, exports.generateExpiredToken)(User_1.UserRole.ADMIN),
    expiredManager: () => (0, exports.generateExpiredToken)(User_1.UserRole.MANAGER),
    expiredEmployee: () => (0, exports.generateExpiredToken)(User_1.UserRole.EMPLOYEE),
    // Invalid signature tokens
    invalidSignatureAdmin: () => (0, exports.generateInvalidSignatureToken)(User_1.UserRole.ADMIN),
    invalidSignatureManager: () => (0, exports.generateInvalidSignatureToken)(User_1.UserRole.MANAGER),
    invalidSignatureEmployee: () => (0, exports.generateInvalidSignatureToken)(User_1.UserRole.EMPLOYEE),
    // Malformed tokens
    missingId: () => (0, exports.generateTokenWithMissingClaims)('id'),
    missingRole: () => (0, exports.generateTokenWithMissingClaims)('role'),
    missingClientId: () => (0, exports.generateTokenWithMissingClaims)('client_id'),
    invalidRole: () => (0, exports.generateTokenWithInvalidRole)(),
    // Malformed token strings
    emptyToken: () => '',
    invalidFormat: () => 'invalid.token.format',
    randomString: () => 'this-is-not-a-jwt-token',
    // Authorization header formats
    validAuthHeader: (role) => `Bearer ${(0, exports.generateTokenForRole)(role)}`,
    invalidAuthHeader: () => 'Basic dXNlcjpwYXNz', // Wrong auth type
    malformedAuthHeader: () => 'Bearer', // Missing token
    wrongCaseAuthHeader: (role) => `bearer ${(0, exports.generateTokenForRole)(role)}`, // Wrong case
};
/**
 * Utility function to decode test token payload (for verification)
 */
const decodeTestToken = (token) => {
    try {
        return jsonwebtoken_1.default.verify(token, exports.TEST_JWT_SECRET);
    }
    catch (error) {
        return null;
    }
};
exports.decodeTestToken = decodeTestToken;
/**
 * Utility function to get token payload without verification (for testing malformed tokens)
 */
const getTokenPayloadUnsafe = (token) => {
    try {
        return jsonwebtoken_1.default.decode(token);
    }
    catch (error) {
        return null;
    }
};
exports.getTokenPayloadUnsafe = getTokenPayloadUnsafe;
/**
 * Pre-generated test tokens for consistent testing
 * These tokens have fixed values for reproducible tests
 */
exports.PreGeneratedTestTokens = {
    // Valid tokens (expire in 24 hours from generation)
    ADMIN_TOKEN: (0, exports.generateAdminToken)({ expiresIn: '24h', userId: 'admin-test-user', clientId: 'test-client-admin' }),
    MANAGER_TOKEN: (0, exports.generateManagerToken)({ expiresIn: '24h', userId: 'manager-test-user', clientId: 'test-client-manager' }),
    EMPLOYEE_TOKEN: (0, exports.generateEmployeeToken)({ expiresIn: '24h', userId: 'employee-test-user', clientId: 'test-client-employee' }),
    // Expired tokens
    EXPIRED_ADMIN_TOKEN: (0, exports.generateExpiredToken)(User_1.UserRole.ADMIN, { userId: 'expired-admin-user', clientId: 'test-client-admin' }),
    EXPIRED_MANAGER_TOKEN: (0, exports.generateExpiredToken)(User_1.UserRole.MANAGER, { userId: 'expired-manager-user', clientId: 'test-client-manager' }),
    EXPIRED_EMPLOYEE_TOKEN: (0, exports.generateExpiredToken)(User_1.UserRole.EMPLOYEE, { userId: 'expired-employee-user', clientId: 'test-client-employee' }),
    // Invalid tokens
    INVALID_SIGNATURE_TOKEN: (0, exports.generateInvalidSignatureToken)(User_1.UserRole.ADMIN, { userId: 'invalid-admin-user', clientId: 'test-client-admin' }),
    MISSING_ROLE_TOKEN: (0, exports.generateTokenWithMissingClaims)('role'),
    INVALID_ROLE_TOKEN: (0, exports.generateTokenWithInvalidRole)({ userId: 'invalid-role-user', clientId: 'test-client-invalid' }),
};
//# sourceMappingURL=test-token-generator.js.map
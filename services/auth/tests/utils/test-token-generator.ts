/**
 * Test JWT Token Generation Utility
 * Provides easy-to-use functions for generating JWT tokens for testing various scenarios
 * Requirements: 5.1, 5.2, 5.3, 5.4
 */

import jwt from 'jsonwebtoken';
import { UserRole } from '../../src/models/User';

// Test JWT secret (for testing only)
export const TEST_JWT_SECRET = 'test-secret-key-for-property-testing';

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
export const generateAdminToken = (options: TokenGenerationOptions = {}): string => {
  const payload: TestJwtPayload = {
    id: options.userId || '123e4567-e89b-12d3-a456-426614174000',
    role: UserRole.ADMIN,
    client_id: options.clientId || 'client_admin',
    ...options.customClaims
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET, { 
    expiresIn: options.expiresIn || '1h'
  });
};

/**
 * Generate valid JWT token for MANAGER role
 * Requirement 5.2: Generate valid JWT tokens for MANAGER role with proper claims and signatures
 */
export const generateManagerToken = (options: TokenGenerationOptions = {}): string => {
  const payload: TestJwtPayload = {
    id: options.userId || '223e4567-e89b-12d3-a456-426614174001',
    role: UserRole.MANAGER,
    client_id: options.clientId || 'client_manager',
    ...options.customClaims
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET, { 
    expiresIn: options.expiresIn || '1h'
  });
};

/**
 * Generate valid JWT token for EMPLOYEE role
 * Requirement 5.3: Generate valid JWT tokens for EMPLOYEE role with proper claims and signatures
 */
export const generateEmployeeToken = (options: TokenGenerationOptions = {}): string => {
  const payload: TestJwtPayload = {
    id: options.userId || '323e4567-e89b-12d3-a456-426614174002',
    role: UserRole.EMPLOYEE,
    client_id: options.clientId || 'client_employee',
    ...options.customClaims
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET, { 
    expiresIn: options.expiresIn || '1h'
  });
};

/**
 * Generate JWT token for any role
 * Requirement 5.4: Create tokens for testing various scenarios
 */
export const generateTokenForRole = (role: UserRole, options: TokenGenerationOptions = {}): string => {
  switch (role) {
    case UserRole.ADMIN:
      return generateAdminToken(options);
    case UserRole.MANAGER:
      return generateManagerToken(options);
    case UserRole.EMPLOYEE:
      return generateEmployeeToken(options);
    default:
      throw new Error(`Unsupported role: ${role}`);
  }
};

/**
 * Generate expired JWT token for any role
 * Requirement 5.4: Create tokens for testing various scenarios (expired tokens)
 */
export const generateExpiredToken = (role: UserRole, options: TokenGenerationOptions = {}): string => {
  const payload: TestJwtPayload = {
    id: options.userId || `expired-${role.toLowerCase()}-user`,
    role,
    client_id: options.clientId || `client_${role.toLowerCase()}`,
    exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
    iat: Math.floor(Date.now() / 1000) - 7200,  // Issued 2 hours ago
    ...options.customClaims
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET);
};

/**
 * Generate JWT token with invalid signature
 * Requirement 5.4: Create tokens for testing various scenarios (invalid tokens)
 */
export const generateInvalidSignatureToken = (role: UserRole, options: TokenGenerationOptions = {}): string => {
  const payload: TestJwtPayload = {
    id: options.userId || `invalid-${role.toLowerCase()}-user`,
    role,
    client_id: options.clientId || `client_${role.toLowerCase()}`,
    ...options.customClaims
  };
  
  // Sign with wrong secret to create invalid signature
  return jwt.sign(payload, 'wrong-secret-key', { 
    expiresIn: options.expiresIn || '1h'
  });
};

/**
 * Generate JWT token with missing required claims
 * Requirement 5.4: Create tokens for testing various scenarios (malformed tokens)
 */
export const generateTokenWithMissingClaims = (missingClaim: 'id' | 'role' | 'client_id'): string => {
  const basePayload: any = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    role: UserRole.ADMIN,
    client_id: 'client_admin'
  };
  
  // Remove the specified claim
  delete basePayload[missingClaim];
  
  return jwt.sign(basePayload, TEST_JWT_SECRET, { expiresIn: '1h' });
};

/**
 * Generate JWT token with invalid role
 * Requirement 5.4: Create tokens for testing various scenarios (invalid role)
 */
export const generateTokenWithInvalidRole = (options: TokenGenerationOptions = {}): string => {
  const payload = {
    id: options.userId || '123e4567-e89b-12d3-a456-426614174000',
    role: 'INVALID_ROLE', // Invalid role not in UserRole enum
    client_id: options.clientId || 'client_invalid',
    ...options.customClaims
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET, { 
    expiresIn: options.expiresIn || '1h'
  });
};

/**
 * Test token scenarios for comprehensive testing
 * Requirement 5.4: Create tokens for testing various scenarios
 */
export const TestTokenScenarios = {
  // Valid tokens for each role
  validAdmin: () => generateAdminToken(),
  validManager: () => generateManagerToken(),
  validEmployee: () => generateEmployeeToken(),
  
  // Expired tokens
  expiredAdmin: () => generateExpiredToken(UserRole.ADMIN),
  expiredManager: () => generateExpiredToken(UserRole.MANAGER),
  expiredEmployee: () => generateExpiredToken(UserRole.EMPLOYEE),
  
  // Invalid signature tokens
  invalidSignatureAdmin: () => generateInvalidSignatureToken(UserRole.ADMIN),
  invalidSignatureManager: () => generateInvalidSignatureToken(UserRole.MANAGER),
  invalidSignatureEmployee: () => generateInvalidSignatureToken(UserRole.EMPLOYEE),
  
  // Malformed tokens
  missingId: () => generateTokenWithMissingClaims('id'),
  missingRole: () => generateTokenWithMissingClaims('role'),
  missingClientId: () => generateTokenWithMissingClaims('client_id'),
  invalidRole: () => generateTokenWithInvalidRole(),
  
  // Malformed token strings
  emptyToken: () => '',
  invalidFormat: () => 'invalid.token.format',
  randomString: () => 'this-is-not-a-jwt-token',
  
  // Authorization header formats
  validAuthHeader: (role: UserRole) => `Bearer ${generateTokenForRole(role)}`,
  invalidAuthHeader: () => 'Basic dXNlcjpwYXNz', // Wrong auth type
  malformedAuthHeader: () => 'Bearer', // Missing token
  wrongCaseAuthHeader: (role: UserRole) => `bearer ${generateTokenForRole(role)}`, // Wrong case
};

/**
 * Utility function to decode test token payload (for verification)
 */
export const decodeTestToken = (token: string): TestJwtPayload | null => {
  try {
    return jwt.verify(token, TEST_JWT_SECRET) as TestJwtPayload;
  } catch (error) {
    return null;
  }
};

/**
 * Utility function to get token payload without verification (for testing malformed tokens)
 */
export const getTokenPayloadUnsafe = (token: string): any => {
  try {
    return jwt.decode(token);
  } catch (error) {
    return null;
  }
};

/**
 * Pre-generated test tokens for consistent testing
 * These tokens have fixed values for reproducible tests
 */
export const PreGeneratedTestTokens = {
  // Valid tokens (expire in 24 hours from generation)
  ADMIN_TOKEN: generateAdminToken({ expiresIn: '24h', userId: 'admin-test-user', clientId: 'test-client-admin' }),
  MANAGER_TOKEN: generateManagerToken({ expiresIn: '24h', userId: 'manager-test-user', clientId: 'test-client-manager' }),
  EMPLOYEE_TOKEN: generateEmployeeToken({ expiresIn: '24h', userId: 'employee-test-user', clientId: 'test-client-employee' }),
  
  // Expired tokens
  EXPIRED_ADMIN_TOKEN: generateExpiredToken(UserRole.ADMIN, { userId: 'expired-admin-user', clientId: 'test-client-admin' }),
  EXPIRED_MANAGER_TOKEN: generateExpiredToken(UserRole.MANAGER, { userId: 'expired-manager-user', clientId: 'test-client-manager' }),
  EXPIRED_EMPLOYEE_TOKEN: generateExpiredToken(UserRole.EMPLOYEE, { userId: 'expired-employee-user', clientId: 'test-client-employee' }),
  
  // Invalid tokens
  INVALID_SIGNATURE_TOKEN: generateInvalidSignatureToken(UserRole.ADMIN, { userId: 'invalid-admin-user', clientId: 'test-client-admin' }),
  MISSING_ROLE_TOKEN: generateTokenWithMissingClaims('role'),
  INVALID_ROLE_TOKEN: generateTokenWithInvalidRole({ userId: 'invalid-role-user', clientId: 'test-client-invalid' }),
};
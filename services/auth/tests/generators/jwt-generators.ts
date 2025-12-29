/**
 * JWT token generators for property-based testing
 * Generates valid and invalid JWT tokens for authentication testing
 */

import fc from 'fast-check';
import jwt from 'jsonwebtoken';
import { UserRole } from '../../src/models/User';

// Test JWT secret (for testing only)
export const TEST_JWT_SECRET = 'test-secret-key-for-property-testing';

/**
 * Generate valid JWT payload
 */
export const validJwtPayloadGenerator = (): fc.Arbitrary<any> =>
  fc.record({
    id: fc.uuid(),
    role: fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE),
    client_id: fc.string({ minLength: 5, maxLength: 20 }),
    exp: fc.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }), // 1-24 hours from now
    iat: fc.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) }) // Up to 1 hour ago
  });

/**
 * Generate expired JWT payload
 */
export const expiredJwtPayloadGenerator = (): fc.Arbitrary<any> =>
  fc.record({
    id: fc.uuid(),
    role: fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE),
    client_id: fc.string({ minLength: 5, maxLength: 20 }),
    exp: fc.integer({ min: Math.floor(Date.now() / 1000) - 86400, max: Math.floor(Date.now() / 1000) - 1 }), // 1 second to 24 hours ago
    iat: fc.integer({ min: Math.floor(Date.now() / 1000) - 172800, max: Math.floor(Date.now() / 1000) - 3600 }) // 1-48 hours ago
  });

/**
 * Generate valid ADMIN JWT token
 */
export const validAdminTokenGenerator = (): fc.Arbitrary<string> =>
  fc.record({
    id: fc.uuid(),
    role: fc.constant(UserRole.ADMIN),
    client_id: fc.string({ minLength: 5, maxLength: 20 }),
    exp: fc.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }),
    iat: fc.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) })
  }).map(payload => jwt.sign(payload, TEST_JWT_SECRET));

/**
 * Generate valid MANAGER JWT token
 */
export const validManagerTokenGenerator = (): fc.Arbitrary<string> =>
  fc.record({
    id: fc.uuid(),
    role: fc.constant(UserRole.MANAGER),
    client_id: fc.string({ minLength: 5, maxLength: 20 }),
    exp: fc.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }),
    iat: fc.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) })
  }).map(payload => jwt.sign(payload, TEST_JWT_SECRET));

/**
 * Generate valid EMPLOYEE JWT token
 */
export const validEmployeeTokenGenerator = (): fc.Arbitrary<string> =>
  fc.record({
    id: fc.uuid(),
    role: fc.constant(UserRole.EMPLOYEE),
    client_id: fc.string({ minLength: 5, maxLength: 20 }),
    exp: fc.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }),
    iat: fc.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) })
  }).map(payload => jwt.sign(payload, TEST_JWT_SECRET));

/**
 * Generate non-ADMIN JWT tokens (MANAGER or EMPLOYEE)
 */
export const validNonAdminTokenGenerator = (): fc.Arbitrary<string> =>
  fc.oneof(validManagerTokenGenerator(), validEmployeeTokenGenerator());

/**
 * Generate expired JWT tokens
 */
export const expiredTokenGenerator = (): fc.Arbitrary<string> =>
  expiredJwtPayloadGenerator().map(payload => jwt.sign(payload, TEST_JWT_SECRET));

/**
 * Generate invalid JWT tokens for negative testing
 */
export const invalidTokenGenerator = (): fc.Arbitrary<string> =>
  fc.oneof(
    fc.constant(''), // Empty token
    fc.constant('invalid.token.format'), // Invalid format
    fc.constant('Bearer invalid-token'), // Invalid with Bearer prefix
    fc.string({ minLength: 10, maxLength: 100 }).filter(s => !s.includes('.')), // Random string without dots
    fc.constantFrom(
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature', // Invalid signature
      'invalid.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.invalid', // Invalid header
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid-payload.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c' // Invalid payload
    ),
    // Token with wrong secret
    validJwtPayloadGenerator().map(payload => jwt.sign(payload, 'wrong-secret'))
  );

/**
 * Generate malformed Authorization headers
 */
export const malformedAuthHeaderGenerator = (): fc.Arbitrary<string> =>
  fc.oneof(
    fc.constant(''), // Empty header
    fc.constant('Bearer'), // Missing token
    fc.constant('Basic dXNlcjpwYXNz'), // Wrong auth type
    fc.constant('Token abc123'), // Wrong prefix
    validAdminTokenGenerator(), // Missing Bearer prefix
    validAdminTokenGenerator().map(token => `bearer ${token}`), // Wrong case
    validAdminTokenGenerator().map(token => `Bearer  ${token}`), // Extra space
    fc.string({ minLength: 1, maxLength: 50 }) // Random string
  );

/**
 * Utility function to create test JWT tokens with specific roles
 */
export const createTestToken = (role: UserRole, expiresIn: string = '1h'): string => {
  const payload = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    role,
    client_id: `client_${role.toLowerCase()}`,
    iat: Math.floor(Date.now() / 1000)
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET, { expiresIn });
};

/**
 * Utility function to create expired test JWT token
 */
export const createExpiredTestToken = (role: UserRole): string => {
  const payload = {
    id: '123e4567-e89b-12d3-a456-426614174000',
    role,
    client_id: `client_${role.toLowerCase()}`,
    exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
    iat: Math.floor(Date.now() / 1000) - 7200  // Issued 2 hours ago
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET);
};
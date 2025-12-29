/**
 * Property-based tests for JWT validation
 * Tests JWT token validation and authentication middleware
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { Request, Response } from 'express';
import { authenticateJWT, AuthenticatedRequest, JWT_SECRET } from '../../src/middleware/auth';
import { 
  validAdminTokenGenerator,
  validManagerTokenGenerator,
  validEmployeeTokenGenerator,
  invalidTokenGenerator,
  expiredTokenGenerator,
  malformedAuthHeaderGenerator,
  createTestToken,
  createExpiredTestToken
} from '../generators/jwt-generators';
import { UserRole } from '../../src/models/User';
import { propertyTestConfig } from '../utils/property-test-config';

// Mock Express Response for testing
const createMockResponse = (): Partial<Response> => {
  const res: any = {
    status: (code: number) => {
      res.statusCode = code;
      return res;
    },
    json: (data: any) => {
      res.jsonData = data;
      return res;
    },
    statusCode: 200,
    jsonData: null
  };
  return res;
};

// Mock Express Request for testing
const createMockRequest = (authHeader?: string): AuthenticatedRequest => {
  const req: any = {
    headers: authHeader ? { authorization: authHeader } : {},
    user: undefined
  };
  return req;
};

// Mock next function
const createMockNext = (): { next: () => void; called: boolean } => {
  const mockNext = {
    called: false,
    next: () => {
      mockNext.called = true;
    }
  };
  return mockNext;
};

describe('JWT Validation Properties', () => {
  
  it('Property 4: JWT token validation is enforced', () => {
    /**
     * Feature: user-crud-api, Property 4: JWT token validation is enforced
     * For any request with a JWT token, the system should validate signature, expiration, and role claims correctly
     * Validates: Requirements 3.4, 3.5
     */
    fc.assert(
      fc.property(
        fc.oneof(
          validAdminTokenGenerator(),
          validManagerTokenGenerator(),
          validEmployeeTokenGenerator()
        ),
        (validToken) => {
          const req = createMockRequest(`Bearer ${validToken}`);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute middleware
          authenticateJWT(req, res as Response, next);
          
          // Valid tokens should pass authentication
          expect(called).toBe(true);
          expect(req.user).toBeDefined();
          expect(req.user?.id).toBeDefined();
          expect(req.user?.role).toBeDefined();
          expect(req.user?.client_id).toBeDefined();
          expect(Object.values(UserRole)).toContain(req.user?.role);
          expect(res.statusCode).toBe(200); // Should not set error status
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 10: Invalid tokens are rejected', () => {
    /**
     * Feature: user-crud-api, Property 10: Invalid tokens are rejected
     * For any malformed or invalid JWT token, the system should return 401 Unauthorized with appropriate error message
     * Validates: Requirements 3.4, 3.5
     */
    fc.assert(
      fc.property(
        invalidTokenGenerator(),
        (invalidToken) => {
          const req = createMockRequest(`Bearer ${invalidToken}`);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute middleware
          authenticateJWT(req, res as Response, next);
          
          // Invalid tokens should be rejected
          expect(called).toBe(false);
          expect(req.user).toBeUndefined();
          expect(res.statusCode).toBe(401);
          expect(res.jsonData).toBeDefined();
          expect(res.jsonData.error).toBeDefined();
          expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
          expect(res.jsonData.error.message).toBeDefined();
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 10: Expired tokens are rejected', () => {
    /**
     * Feature: user-crud-api, Property 10: Invalid tokens are rejected (expired case)
     * For any expired JWT token, the system should return 401 Unauthorized
     * Validates: Requirements 3.4, 3.5
     */
    fc.assert(
      fc.property(
        fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE),
        (role) => {
          const expiredToken = createExpiredTestToken(role);
          const req = createMockRequest(`Bearer ${expiredToken}`);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute middleware
          authenticateJWT(req, res as Response, next);
          
          // Expired tokens should be rejected
          expect(called).toBe(false);
          expect(req.user).toBeUndefined();
          expect(res.statusCode).toBe(401);
          expect(res.jsonData).toBeDefined();
          expect(res.jsonData.error).toBeDefined();
          expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
          expect(res.jsonData.error.message).toContain('expired');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 10: Malformed Authorization headers are rejected', () => {
    /**
     * Feature: user-crud-api, Property 10: Invalid tokens are rejected (malformed headers)
     * For any malformed Authorization header, the system should return 401 Unauthorized
     * Validates: Requirements 3.4, 3.5
     */
    fc.assert(
      fc.property(
        malformedAuthHeaderGenerator(),
        (malformedHeader) => {
          const req = createMockRequest(malformedHeader);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute middleware
          authenticateJWT(req, res as Response, next);
          
          // Malformed headers should be rejected
          expect(called).toBe(false);
          expect(req.user).toBeUndefined();
          expect(res.statusCode).toBe(401);
          expect(res.jsonData).toBeDefined();
          expect(res.jsonData.error).toBeDefined();
          expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 10: Missing Authorization header is rejected', () => {
    /**
     * Feature: user-crud-api, Property 10: Invalid tokens are rejected (missing header)
     * For any request without Authorization header, the system should return 401 Unauthorized
     * Validates: Requirements 3.4, 3.5
     */
    const req = createMockRequest(); // No auth header
    const res = createMockResponse();
    const { next, called } = createMockNext();
    
    // Execute middleware
    authenticateJWT(req, res as Response, next);
    
    // Missing header should be rejected
    expect(called).toBe(false);
    expect(req.user).toBeUndefined();
    expect(res.statusCode).toBe(401);
    expect(res.jsonData).toBeDefined();
    expect(res.jsonData.error).toBeDefined();
    expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
    expect(res.jsonData.error.message).toContain('Authorization header is required');
  });

  it('Property 4: Valid token extracts correct user information', () => {
    /**
     * Feature: user-crud-api, Property 4: JWT token validation is enforced (user extraction)
     * For any valid JWT token, the system should correctly extract user id, role, and client_id
     * Validates: Requirements 3.4, 3.5
     */
    fc.assert(
      fc.property(
        fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE),
        (role) => {
          const validToken = createTestToken(role);
          const req = createMockRequest(`Bearer ${validToken}`);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute middleware
          authenticateJWT(req, res as Response, next);
          
          // Should successfully authenticate and extract user info
          expect(called).toBe(true);
          expect(req.user).toBeDefined();
          expect(req.user?.id).toBe('123e4567-e89b-12d3-a456-426614174000');
          expect(req.user?.role).toBe(role);
          expect(req.user?.client_id).toBe(`client_${role.toLowerCase()}`);
          expect(typeof req.user?.exp).toBe('number');
          expect(typeof req.user?.iat).toBe('number');
        }
      ),
      propertyTestConfig
    );
  });
});
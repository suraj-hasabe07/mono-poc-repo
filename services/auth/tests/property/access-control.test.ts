/**
 * Property-based tests for access control
 * Tests role-based authorization and access control middleware
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { Request, Response } from 'express';
import { requireRole, requireAdmin, AuthenticatedRequest } from '../../src/middleware/auth';
import { userEndpointAuth } from '../../src/middleware/userAuth';
import { 
  validAdminTokenGenerator,
  validNonAdminTokenGenerator,
  createTestToken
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

// Mock Express Request with authenticated user
const createAuthenticatedRequest = (role: UserRole): AuthenticatedRequest => {
  const req: any = {
    headers: { authorization: `Bearer ${createTestToken(role)}` },
    user: {
      id: '123e4567-e89b-12d3-a456-426614174000',
      role,
      client_id: `client_${role.toLowerCase()}`,
      exp: Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000)
    }
  };
  return req;
};

// Mock Express Request without authentication
const createUnauthenticatedRequest = (): AuthenticatedRequest => {
  const req: any = {
    headers: {},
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

describe('Access Control Properties', () => {
  
  it('Property 2: ADMIN users have full access', () => {
    /**
     * Feature: user-crud-api, Property 2: ADMIN users have full access
     * For any valid user management operation, when performed by an ADMIN user, the operation should succeed with appropriate response codes
     * Validates: Requirements 3.2, 5.5
     */
    const req = createAuthenticatedRequest(UserRole.ADMIN);
    const res = createMockResponse();
    const { next, called } = createMockNext();
    
    // Execute ADMIN-only middleware
    requireAdmin(req, res as Response, next);
    
    // ADMIN users should have access
    expect(called).toBe(true);
    expect(res.statusCode).toBe(200); // Should not set error status
    expect(res.jsonData).toBeNull(); // Should not send error response
  });

  it('Property 3: Non-ADMIN users are denied access', () => {
    /**
     * Feature: user-crud-api, Property 3: Non-ADMIN users are denied access
     * For any user management operation, when performed by MANAGER or EMPLOYEE users, the system should return 403 Forbidden
     * Validates: Requirements 3.1, 5.6, 5.7, 9.6
     */
    fc.assert(
      fc.property(
        fc.constantFrom(UserRole.MANAGER, UserRole.EMPLOYEE),
        (nonAdminRole) => {
          const req = createAuthenticatedRequest(nonAdminRole);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute ADMIN-only middleware
          requireAdmin(req, res as Response, next);
          
          // Non-ADMIN users should be denied access
          expect(called).toBe(false);
          expect(res.statusCode).toBe(403);
          expect(res.jsonData).toBeDefined();
          expect(res.jsonData.error).toBeDefined();
          expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
          expect(res.jsonData.error.message).toContain('Insufficient permissions');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 9: Unauthenticated requests are rejected', () => {
    /**
     * Feature: user-crud-api, Property 9: Unauthenticated requests are rejected
     * For any user management endpoint accessed without authentication, the system should return 401 Unauthorized
     * Validates: Requirements 3.3
     */
    const req = createUnauthenticatedRequest();
    const res = createMockResponse();
    const { next, called } = createMockNext();
    
    // Execute ADMIN-only middleware on unauthenticated request
    requireAdmin(req, res as Response, next);
    
    // Unauthenticated requests should be rejected
    expect(called).toBe(false);
    expect(res.statusCode).toBe(401);
    expect(res.jsonData).toBeDefined();
    expect(res.jsonData.error).toBeDefined();
    expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
    expect(res.jsonData.error.message).toContain('not authenticated');
  });

  it('Property 2: ADMIN role validation with requireRole middleware', () => {
    /**
     * Feature: user-crud-api, Property 2: ADMIN users have full access (requireRole variant)
     * For any role-based middleware configured for ADMIN access, ADMIN users should be granted access
     * Validates: Requirements 3.2, 5.5
     */
    const req = createAuthenticatedRequest(UserRole.ADMIN);
    const res = createMockResponse();
    const { next, called } = createMockNext();
    
    // Execute role-based middleware requiring ADMIN
    const adminOnlyMiddleware = requireRole([UserRole.ADMIN]);
    adminOnlyMiddleware(req, res as Response, next);
    
    // ADMIN users should have access
    expect(called).toBe(true);
    expect(res.statusCode).toBe(200);
    expect(res.jsonData).toBeNull();
  });

  it('Property 3: Multiple role validation denies non-matching roles', () => {
    /**
     * Feature: user-crud-api, Property 3: Non-ADMIN users are denied access (multiple roles)
     * For any role-based middleware, users without matching roles should be denied access
     * Validates: Requirements 3.1, 5.6, 5.7, 9.6
     */
    fc.assert(
      fc.property(
        fc.constantFrom(UserRole.MANAGER, UserRole.EMPLOYEE),
        (userRole) => {
          const req = createAuthenticatedRequest(userRole);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute role-based middleware requiring ADMIN only
          const adminOnlyMiddleware = requireRole([UserRole.ADMIN]);
          adminOnlyMiddleware(req, res as Response, next);
          
          // Non-ADMIN users should be denied
          expect(called).toBe(false);
          expect(res.statusCode).toBe(403);
          expect(res.jsonData).toBeDefined();
          expect(res.jsonData.error).toBeDefined();
          expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 2: Multiple allowed roles grant access to matching users', () => {
    /**
     * Feature: user-crud-api, Property 2: ADMIN users have full access (multiple allowed roles)
     * For any role-based middleware with multiple allowed roles, users with matching roles should be granted access
     * Validates: Requirements 3.2, 5.5
     */
    fc.assert(
      fc.property(
        fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER),
        (allowedRole) => {
          const req = createAuthenticatedRequest(allowedRole);
          const res = createMockResponse();
          const { next, called } = createMockNext();
          
          // Execute role-based middleware allowing both ADMIN and MANAGER
          const multiRoleMiddleware = requireRole([UserRole.ADMIN, UserRole.MANAGER]);
          multiRoleMiddleware(req, res as Response, next);
          
          // Users with allowed roles should have access
          expect(called).toBe(true);
          expect(res.statusCode).toBe(200);
          expect(res.jsonData).toBeNull();
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 3: Role validation checks exact role match', () => {
    /**
     * Feature: user-crud-api, Property 3: Non-ADMIN users are denied access (exact matching)
     * For any role-based middleware, only users with exactly matching roles should be granted access
     * Validates: Requirements 3.1, 5.6, 5.7, 9.6
     */
    const employeeReq = createAuthenticatedRequest(UserRole.EMPLOYEE);
    const res = createMockResponse();
    const { next, called } = createMockNext();
    
    // Execute role-based middleware allowing only MANAGER
    const managerOnlyMiddleware = requireRole([UserRole.MANAGER]);
    managerOnlyMiddleware(employeeReq, res as Response, next);
    
    // EMPLOYEE should be denied access to MANAGER-only endpoint
    expect(called).toBe(false);
    expect(res.statusCode).toBe(403);
    expect(res.jsonData).toBeDefined();
    expect(res.jsonData.error).toBeDefined();
    expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
    expect(res.jsonData.error.details).toContain('MANAGER');
    expect(res.jsonData.error.details).toContain('EMPLOYEE');
  });
});
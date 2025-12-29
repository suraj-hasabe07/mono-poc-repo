/**
 * Token Validation Test Scenarios
 * Comprehensive test scenarios for JWT token validation covering all requirements 5.5-5.8
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { Request, Response } from 'express';
import { authenticateJWT, requireAdmin, AuthenticatedRequest } from '../../src/middleware/auth';
import { userEndpointAuth } from '../../src/middleware/userAuth';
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
  decodeTestToken
} from '../utils/test-token-generator';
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
    headersSent: false,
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
const createMockNext = (): { next: () => void; called: boolean; error?: any } => {
  const mockNext = {
    called: false,
    error: undefined,
    next: (error?: any) => {
      mockNext.called = true;
      mockNext.error = error;
    }
  };
  return mockNext;
};

describe('Token Validation Test Scenarios', () => {

  describe('Requirement 5.5: ADMIN token access to all operations', () => {
    
    it('ADMIN tokens should grant full access to user management operations', () => {
      /**
       * Requirement 5.5: When ADMIN tokens are used THEN the Auth_Service SHALL grant full access to all user management operations
       */
      const adminToken = generateAdminToken();
      const req = createMockRequest(`Bearer ${adminToken}`);
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      // Test authentication middleware
      authenticateJWT(req, res as Response, next);
      
      expect(called).toBe(true);
      expect(req.user).toBeDefined();
      expect(req.user?.role).toBe(UserRole.ADMIN);
      expect(res.statusCode).toBe(200);
      expect(res.jsonData).toBeNull();
    });

    it('ADMIN tokens should pass authorization middleware', () => {
      /**
       * Requirement 5.5: ADMIN users should have access to ADMIN-only endpoints
       */
      const adminToken = generateAdminToken();
      const req = createMockRequest(`Bearer ${adminToken}`);
      
      // Simulate authenticated request (middleware would have set this)
      const decodedToken = decodeTestToken(adminToken);
      req.user = decodedToken || undefined;
      
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      // Test authorization middleware
      requireAdmin(req, res as Response, next);
      
      expect(called).toBe(true);
      expect(res.statusCode).toBe(200);
      expect(res.jsonData).toBeNull();
    });

    it('Property: ADMIN tokens grant access across all user operations', () => {
      /**
       * Property-based test: For any ADMIN token, all user management operations should be accessible
       */
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.uuid(),
            clientId: fc.string({ minLength: 5, maxLength: 20 }),
            expiresIn: fc.constantFrom('1h', '2h', '24h')
          }),
          (tokenOptions) => {
            const adminToken = generateAdminToken(tokenOptions);
            const req = createMockRequest(`Bearer ${adminToken}`);
            const res = createMockResponse();
            const { next, called } = createMockNext();
            
            // Test full authentication and authorization chain
            authenticateJWT(req, res as Response, (authError) => {
              if (authError) {
                expect.fail('Authentication should succeed for valid ADMIN token');
              }
              
              // Now test authorization
              requireAdmin(req, res as Response, next);
              
              expect(called).toBe(true);
              expect(req.user?.role).toBe(UserRole.ADMIN);
              expect(res.statusCode).toBe(200);
            });
          }
        ),
        propertyTestConfig
      );
    });
  });

  describe('Requirement 5.6: MANAGER token access denial', () => {
    
    it('MANAGER tokens should be denied access to user management operations', () => {
      /**
       * Requirement 5.6: When MANAGER tokens are used THEN the Auth_Service SHALL deny access to user management operations with 403 error
       */
      const managerToken = generateManagerToken();
      const req = createMockRequest(`Bearer ${managerToken}`);
      
      // Simulate authenticated request
      const decodedToken = decodeTestToken(managerToken);
      req.user = decodedToken || undefined;
      
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      // Test authorization middleware
      requireAdmin(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(res.statusCode).toBe(403);
      expect(res.jsonData).toBeDefined();
      expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
      expect(res.jsonData.error.message).toContain('Insufficient permissions');
    });

    it('Property: MANAGER tokens are consistently denied access', () => {
      /**
       * Property-based test: For any MANAGER token, user management operations should be denied
       */
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.uuid(),
            clientId: fc.string({ minLength: 5, maxLength: 20 }),
            expiresIn: fc.constantFrom('1h', '2h', '24h')
          }),
          (tokenOptions) => {
            const managerToken = generateManagerToken(tokenOptions);
            const req = createMockRequest(`Bearer ${managerToken}`);
            
            // Simulate successful authentication
            const decodedToken = decodeTestToken(managerToken);
            req.user = decodedToken || undefined;
            
            const res = createMockResponse();
            const { next, called } = createMockNext();
            
            requireAdmin(req, res as Response, next);
            
            expect(called).toBe(false);
            expect(res.statusCode).toBe(403);
            expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
          }
        ),
        propertyTestConfig
      );
    });
  });

  describe('Requirement 5.7: EMPLOYEE token access denial', () => {
    
    it('EMPLOYEE tokens should be denied access to user management operations', () => {
      /**
       * Requirement 5.7: When EMPLOYEE tokens are used THEN the Auth_Service SHALL deny access to user management operations with 403 error
       */
      const employeeToken = generateEmployeeToken();
      const req = createMockRequest(`Bearer ${employeeToken}`);
      
      // Simulate authenticated request
      const decodedToken = decodeTestToken(employeeToken);
      req.user = decodedToken || undefined;
      
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      // Test authorization middleware
      requireAdmin(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(res.statusCode).toBe(403);
      expect(res.jsonData).toBeDefined();
      expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
      expect(res.jsonData.error.message).toContain('Insufficient permissions');
    });

    it('Property: EMPLOYEE tokens are consistently denied access', () => {
      /**
       * Property-based test: For any EMPLOYEE token, user management operations should be denied
       */
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.uuid(),
            clientId: fc.string({ minLength: 5, maxLength: 20 }),
            expiresIn: fc.constantFrom('1h', '2h', '24h')
          }),
          (tokenOptions) => {
            const employeeToken = generateEmployeeToken(tokenOptions);
            const req = createMockRequest(`Bearer ${employeeToken}`);
            
            // Simulate successful authentication
            const decodedToken = decodeTestToken(employeeToken);
            req.user = decodedToken || undefined;
            
            const res = createMockResponse();
            const { next, called } = createMockNext();
            
            requireAdmin(req, res as Response, next);
            
            expect(called).toBe(false);
            expect(res.statusCode).toBe(403);
            expect(res.jsonData.error.code).toBe('AUTHORIZATION_ERROR');
          }
        ),
        propertyTestConfig
      );
    });
  });

  describe('Requirement 5.8: Invalid and expired token handling', () => {
    
    it('Expired tokens should be rejected with 401 error', () => {
      /**
       * Requirement 5.8: When token validation occurs THEN the Auth_Service SHALL verify token signature, expiration, and role claims
       */
      const expiredToken = generateExpiredToken(UserRole.ADMIN);
      const req = createMockRequest(`Bearer ${expiredToken}`);
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      authenticateJWT(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(req.user).toBeUndefined();
      expect(res.statusCode).toBe(401);
      expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
      expect(res.jsonData.error.message).toContain('expired');
    });

    it('Invalid signature tokens should be rejected with 401 error', () => {
      /**
       * Requirement 5.8: Token signature verification should reject invalid signatures
       */
      const invalidToken = generateInvalidSignatureToken(UserRole.ADMIN);
      const req = createMockRequest(`Bearer ${invalidToken}`);
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      authenticateJWT(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(req.user).toBeUndefined();
      expect(res.statusCode).toBe(401);
      expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
      expect(res.jsonData.error.message).toContain('Invalid JWT token');
    });

    it('Tokens with missing claims should be rejected', () => {
      /**
       * Requirement 5.8: Role claims validation should reject tokens with missing required claims
       */
      const tokenWithMissingRole = generateTokenWithMissingClaims('role');
      const req = createMockRequest(`Bearer ${tokenWithMissingRole}`);
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      authenticateJWT(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(req.user).toBeUndefined();
      expect(res.statusCode).toBe(401);
      expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
      expect(res.jsonData.error.message).toContain('missing required claims');
    });

    it('Tokens with invalid roles should be rejected', () => {
      /**
       * Requirement 5.8: Role claims validation should reject tokens with invalid roles
       */
      const tokenWithInvalidRole = generateTokenWithInvalidRole();
      const req = createMockRequest(`Bearer ${tokenWithInvalidRole}`);
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      authenticateJWT(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(req.user).toBeUndefined();
      expect(res.statusCode).toBe(401);
      expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
      expect(res.jsonData.error.message).toContain('invalid role');
    });

    it('Property: All invalid token types are consistently rejected', () => {
      /**
       * Property-based test: For any invalid token scenario, authentication should fail with 401
       */
      fc.assert(
        fc.property(
          fc.constantFrom(
            'expired',
            'invalidSignature',
            'missingId',
            'missingRole',
            'missingClientId',
            'invalidRole',
            'emptyToken',
            'invalidFormat',
            'randomString'
          ),
          (invalidTokenType) => {
            let invalidToken: string;
            
            switch (invalidTokenType) {
              case 'expired':
                invalidToken = TestTokenScenarios.expiredAdmin();
                break;
              case 'invalidSignature':
                invalidToken = TestTokenScenarios.invalidSignatureAdmin();
                break;
              case 'missingId':
                invalidToken = TestTokenScenarios.missingId();
                break;
              case 'missingRole':
                invalidToken = TestTokenScenarios.missingRole();
                break;
              case 'missingClientId':
                invalidToken = TestTokenScenarios.missingClientId();
                break;
              case 'invalidRole':
                invalidToken = TestTokenScenarios.invalidRole();
                break;
              case 'emptyToken':
                invalidToken = TestTokenScenarios.emptyToken();
                break;
              case 'invalidFormat':
                invalidToken = TestTokenScenarios.invalidFormat();
                break;
              case 'randomString':
                invalidToken = TestTokenScenarios.randomString();
                break;
              default:
                invalidToken = 'unknown-invalid-token';
            }
            
            const req = createMockRequest(`Bearer ${invalidToken}`);
            const res = createMockResponse();
            const { next, called } = createMockNext();
            
            authenticateJWT(req, res as Response, next);
            
            expect(called).toBe(false);
            expect(req.user).toBeUndefined();
            expect(res.statusCode).toBe(401);
            expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
          }
        ),
        propertyTestConfig
      );
    });
  });

  describe('Comprehensive Token Validation Scenarios', () => {
    
    it('Pre-generated tokens work correctly for all roles', () => {
      /**
       * Test pre-generated tokens for consistent behavior across test runs
       */
      const scenarios = [
        { token: PreGeneratedTestTokens.ADMIN_TOKEN, expectedRole: UserRole.ADMIN, shouldPass: true },
        { token: PreGeneratedTestTokens.MANAGER_TOKEN, expectedRole: UserRole.MANAGER, shouldPass: true },
        { token: PreGeneratedTestTokens.EMPLOYEE_TOKEN, expectedRole: UserRole.EMPLOYEE, shouldPass: true }
      ];
      
      scenarios.forEach(({ token, expectedRole, shouldPass }) => {
        const req = createMockRequest(`Bearer ${token}`);
        const res = createMockResponse();
        const { next, called } = createMockNext();
        
        authenticateJWT(req, res as Response, next);
        
        if (shouldPass) {
          expect(called).toBe(true);
          expect(req.user?.role).toBe(expectedRole);
          expect(res.statusCode).toBe(200);
        } else {
          expect(called).toBe(false);
          expect(res.statusCode).toBe(401);
        }
      });
    });

    it('Pre-generated invalid tokens are consistently rejected', () => {
      /**
       * Test pre-generated invalid tokens for consistent behavior
       */
      const invalidTokens = [
        PreGeneratedTestTokens.EXPIRED_ADMIN_TOKEN,
        PreGeneratedTestTokens.INVALID_SIGNATURE_TOKEN,
        PreGeneratedTestTokens.MISSING_ROLE_TOKEN,
        PreGeneratedTestTokens.INVALID_ROLE_TOKEN
      ];
      
      invalidTokens.forEach((token) => {
        const req = createMockRequest(`Bearer ${token}`);
        const res = createMockResponse();
        const { next, called } = createMockNext();
        
        authenticateJWT(req, res as Response, next);
        
        expect(called).toBe(false);
        expect(req.user).toBeUndefined();
        expect(res.statusCode).toBe(401);
        expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
      });
    });

    it('Authorization header format validation', () => {
      /**
       * Test various authorization header formats
       */
      const validToken = generateAdminToken();
      
      const headerScenarios = [
        { header: `Bearer ${validToken}`, shouldPass: true, description: 'Valid Bearer token' },
        { header: `bearer ${validToken}`, shouldPass: false, description: 'Wrong case Bearer' },
        { header: `Basic ${validToken}`, shouldPass: false, description: 'Wrong auth type' },
        { header: `Bearer`, shouldPass: false, description: 'Missing token' },
        { header: `Bearer  ${validToken}`, shouldPass: false, description: 'Extra space' },
        { header: validToken, shouldPass: false, description: 'Missing Bearer prefix' },
        { header: '', shouldPass: false, description: 'Empty header' }
      ];
      
      headerScenarios.forEach(({ header, shouldPass, description }) => {
        const req = createMockRequest(header);
        const res = createMockResponse();
        const { next, called } = createMockNext();
        
        authenticateJWT(req, res as Response, next);
        
        if (shouldPass) {
          expect(called).toBe(true);
          expect(req.user).toBeDefined();
          expect(res.statusCode).toBe(200);
        } else {
          expect(called).toBe(false);
          expect(req.user).toBeUndefined();
          expect(res.statusCode).toBe(401);
          expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
        }
      });
    });

    it('Missing authorization header is rejected', () => {
      /**
       * Test request without authorization header
       */
      const req = createMockRequest(); // No auth header
      const res = createMockResponse();
      const { next, called } = createMockNext();
      
      authenticateJWT(req, res as Response, next);
      
      expect(called).toBe(false);
      expect(req.user).toBeUndefined();
      expect(res.statusCode).toBe(401);
      expect(res.jsonData.error.code).toBe('AUTHENTICATION_ERROR');
      expect(res.jsonData.error.message).toContain('Authorization header is required');
    });
  });
});
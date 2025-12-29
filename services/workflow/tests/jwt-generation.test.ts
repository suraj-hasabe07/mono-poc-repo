/**
 * Property-based tests for JWT generation with role claims
 * **Feature: sdd-auth-management, Property 2: JWT generation with role claims**
 */

import * as fc from 'fast-check';
import jwt from 'jsonwebtoken';
import { JWTService } from '../src/services/jwtService';
import { JWTClaims } from '../src/types/auth';

describe('JWT Generation with Role Claims', () => {
  
  /**
   * **Feature: sdd-auth-management, Property 2: JWT generation with role claims**
   * **Validates: Requirements 3.1, 3.2, 3.3, 3.4**
   * 
   * Property: For any valid login request, the generated JWT should be properly formatted 
   * according to JWT standards, contain an ADMIN role claim, and be suitable for subsequent API authentication
   */
  describe('Property 2: JWT generation with role claims', () => {
    
    it('should generate valid JWT tokens with proper format and ADMIN role claims', () => {
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.string({ minLength: 1, maxLength: 100 }),
            role: fc.constantFrom('ADMIN', 'USER', 'GUEST') // Test various roles but expect ADMIN
          }),
          (loginData) => {
            // Generate JWT token using the service
            const token = JWTService.generateToken(loginData.userId, loginData.role);
            
            // Verify token is a non-empty string
            expect(typeof token).toBe('string');
            expect(token.length).toBeGreaterThan(0);
            
            // Verify token has proper JWT structure (3 parts separated by dots)
            const tokenParts = token.split('.');
            expect(tokenParts).toHaveLength(3);
            
            // Verify each part is base64url encoded (non-empty after splitting)
            tokenParts.forEach(part => {
              expect(part.length).toBeGreaterThan(0);
            });
            
            // Verify token can be decoded and verified
            const decoded = JWTService.verifyToken(token);
            expect(decoded).toBeDefined();
            
            // Verify JWT claims structure matches JWTClaims interface
            expect(decoded).toHaveProperty('sub');
            expect(decoded).toHaveProperty('role');
            expect(decoded).toHaveProperty('iat');
            expect(decoded).toHaveProperty('exp');
            
            // Verify claim types
            expect(typeof decoded.sub).toBe('string');
            expect(typeof decoded.role).toBe('string');
            expect(typeof decoded.iat).toBe('number');
            expect(typeof decoded.exp).toBe('number');
            
            // Verify claim values
            expect(decoded.sub).toBe(loginData.userId);
            expect(decoded.role).toBe(loginData.role);
            
            // Verify timestamps are valid
            expect(decoded.iat).toBeGreaterThan(0);
            expect(decoded.exp).toBeGreaterThan(decoded.iat);
            expect(decoded.exp - decoded.iat).toBe(3600); // 1 hour expiration
            
            // Verify token is suitable for API authentication (can be verified)
            expect(() => JWTService.verifyToken(token)).not.toThrow();
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate JWT tokens with ADMIN role when no role is specified (default behavior)', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }),
          (userId) => {
            // Generate JWT token without specifying role (should default to ADMIN)
            const token = JWTService.generateToken(userId);
            
            // Verify token is generated
            expect(typeof token).toBe('string');
            expect(token.length).toBeGreaterThan(0);
            
            // Decode and verify ADMIN role is set by default
            const decoded = JWTService.verifyToken(token);
            expect(decoded.role).toBe('ADMIN');
            expect(decoded.sub).toBe(userId);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate JWT tokens that comply with standard JWT format specifications', () => {
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.string({ minLength: 1, maxLength: 100 }),
            role: fc.string({ minLength: 1, maxLength: 50 })
          }),
          (loginData) => {
            const token = JWTService.generateToken(loginData.userId, loginData.role);
            
            // Verify token can be decoded using standard JWT library
            const secret = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
            const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] }) as JWTClaims;
            
            // Verify standard JWT claims are present
            expect(decoded).toHaveProperty('iat'); // Issued at
            expect(decoded).toHaveProperty('exp'); // Expiration
            expect(decoded).toHaveProperty('sub'); // Subject
            
            // Verify custom role claim is present
            expect(decoded).toHaveProperty('role');
            
            // Verify JWT header contains proper algorithm
            const header = JSON.parse(Buffer.from(token.split('.')[0], 'base64url').toString());
            expect(header.alg).toBe('HS256');
            expect(header.typ).toBe('JWT');
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate JWT tokens with consistent expiration time', () => {
      fc.assert(
        fc.property(
          fc.string({ minLength: 1, maxLength: 100 }),
          (userId) => {
            const beforeGeneration = Math.floor(Date.now() / 1000);
            const token = JWTService.generateToken(userId);
            const afterGeneration = Math.floor(Date.now() / 1000);
            
            const decoded = JWTService.verifyToken(token);
            
            // Verify issued at time is within reasonable bounds
            expect(decoded.iat).toBeGreaterThanOrEqual(beforeGeneration);
            expect(decoded.iat).toBeLessThanOrEqual(afterGeneration);
            
            // Verify expiration is exactly 1 hour (3600 seconds) from issued time
            expect(decoded.exp - decoded.iat).toBe(3600);
            
            // Verify expiration matches service's getExpirationTime method
            expect(decoded.exp - decoded.iat).toBe(JWTService.getExpirationTime());
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate unique JWT tokens for different users but maintain consistent structure', () => {
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 1, maxLength: 100 }), { minLength: 2, maxLength: 10 }),
          (userIds) => {
            // Remove duplicates to ensure we have unique user IDs
            const uniqueUserIds = [...new Set(userIds)];
            if (uniqueUserIds.length < 2) return true; // Skip if not enough unique IDs
            
            const tokens = uniqueUserIds.map(userId => JWTService.generateToken(userId));
            
            // Verify all tokens are different (unique)
            const uniqueTokens = new Set(tokens);
            expect(uniqueTokens.size).toBe(tokens.length);
            
            // Verify all tokens have the same structure and role
            tokens.forEach((token, index) => {
              const decoded = JWTService.verifyToken(token);
              
              // All should have ADMIN role (default)
              expect(decoded.role).toBe('ADMIN');
              
              // Each should have the correct user ID
              expect(decoded.sub).toBe(uniqueUserIds[index]);
              
              // All should have proper JWT structure
              expect(token.split('.')).toHaveLength(3);
            });
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should generate JWT tokens that are suitable for subsequent API authentication', () => {
      fc.assert(
        fc.property(
          fc.record({
            userId: fc.string({ minLength: 1, maxLength: 100 }),
            role: fc.string({ minLength: 1, maxLength: 50 })
          }),
          (loginData) => {
            const token = JWTService.generateToken(loginData.userId, loginData.role);
            
            // Verify token can be extracted from Authorization header format
            const authHeader = `Bearer ${token}`;
            const extractedToken = JWTService.extractTokenFromHeader(authHeader);
            expect(extractedToken).toBe(token);
            
            // Verify extracted token can still be verified
            const decoded = JWTService.verifyToken(extractedToken!);
            expect(decoded.sub).toBe(loginData.userId);
            expect(decoded.role).toBe(loginData.role);
            
            // Verify token is not expired immediately after generation
            const currentTime = Math.floor(Date.now() / 1000);
            expect(decoded.exp).toBeGreaterThan(currentTime);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
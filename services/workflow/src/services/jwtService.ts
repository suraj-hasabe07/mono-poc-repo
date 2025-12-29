import jwt from 'jsonwebtoken';
import { JWTClaims } from '../types/auth';
import { logger } from '../utils/logger';

// JWT configuration
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '1h';

export class JWTService {
  /**
   * Generate a JWT token with role claims
   * @param userId - The user identifier
   * @param role - The user role (hardcoded to ADMIN for demo)
   * @returns JWT token string
   */
  static generateToken(userId: string, role: string = 'ADMIN'): string {
    try {
      const now = Math.floor(Date.now() / 1000);
      const expiresIn = 3600; // 1 hour in seconds
      
      const claims: JWTClaims = {
        sub: userId,
        role: role,
        iat: now,
        exp: now + expiresIn
      };

      const token = jwt.sign(claims, JWT_SECRET, {
        algorithm: 'HS256'
      });

      logger.info(`JWT token generated for user: ${userId} with role: ${role}`);
      return token;
    } catch (error) {
      logger.error('JWT generation error:', error);
      throw new Error('Failed to generate JWT token');
    }
  }

  /**
   * Verify and decode a JWT token
   * @param token - The JWT token to verify
   * @returns Decoded JWT claims
   */
  static verifyToken(token: string): JWTClaims {
    try {
      const decoded = jwt.verify(token, JWT_SECRET, {
        algorithms: ['HS256']
      }) as JWTClaims;

      logger.debug(`JWT token verified for user: ${decoded.sub}`);
      return decoded;
    } catch (error) {
      logger.error('JWT verification error:', error);
      if (error instanceof jwt.TokenExpiredError) {
        throw new Error('JWT token has expired');
      } else if (error instanceof jwt.JsonWebTokenError) {
        throw new Error('Invalid JWT token');
      } else {
        throw new Error('JWT verification failed');
      }
    }
  }

  /**
   * Extract JWT token from Authorization header
   * @param authHeader - The Authorization header value
   * @returns JWT token string or null if not found
   */
  static extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader) {
      return null;
    }

    const parts = authHeader.split(' ');
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return null;
    }

    return parts[1];
  }

  /**
   * Get token expiration time in seconds
   * @returns Expiration time in seconds
   */
  static getExpirationTime(): number {
    return 3600; // 1 hour
  }
}
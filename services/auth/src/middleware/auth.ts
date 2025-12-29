/**
 * JWT Authentication Middleware
 * Validates JWT tokens and extracts user information for authorization
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticationError, AuthorizationError } from '../types/errors';
import { UserRole } from '../models/User';

// JWT secret - in production this should come from environment variables
export const JWT_SECRET = process.env['JWT_SECRET'] || 'test-secret-key-for-property-testing';

/**
 * JWT payload interface
 */
export interface JwtPayload {
  id: string;
  role: UserRole;
  client_id: string;
  exp: number;
  iat: number;
}

// Import ABAC context
import { ABACContext } from '../models/User';

/**
 * Extended Request interface with user information and ABAC context
 */
export interface AuthenticatedRequest extends Request {
  user?: JwtPayload;
  abacContext?: ABACContext;
}

/**
 * JWT Authentication Middleware
 * Validates JWT tokens and extracts user information
 */
export const authenticateJWT = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    
    // Check if Authorization header is present
    if (!authHeader) {
      throw new AuthenticationError('Authorization header is required');
    }
    
    // Check if header follows Bearer token format
    if (!authHeader.startsWith('Bearer ')) {
      throw new AuthenticationError('Authorization header must use Bearer token format');
    }
    
    // Extract token from header
    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    
    if (!token || token.trim() === '') {
      throw new AuthenticationError('JWT token is required');
    }
    
    // Verify and decode the JWT token
    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, JWT_SECRET) as JwtPayload;
    } catch (jwtError: any) {
      if (jwtError.name === 'TokenExpiredError') {
        throw new AuthenticationError('JWT token has expired');
      } else if (jwtError.name === 'JsonWebTokenError') {
        throw new AuthenticationError('Invalid JWT token');
      } else if (jwtError.name === 'NotBeforeError') {
        throw new AuthenticationError('JWT token not active yet');
      } else {
        throw new AuthenticationError('JWT token validation failed');
      }
    }
    
    // Validate required payload fields
    if (!decoded.id || !decoded.role || !decoded.client_id) {
      throw new AuthenticationError('JWT token missing required claims');
    }
    
    // Validate role is a valid UserRole
    if (!Object.values(UserRole).includes(decoded.role)) {
      throw new AuthenticationError('JWT token contains invalid role');
    }
    
    // Check token expiration manually (additional safety check)
    const currentTime = Math.floor(Date.now() / 1000);
    if (decoded.exp && decoded.exp < currentTime) {
      throw new AuthenticationError('JWT token has expired');
    }
    
    // Attach user information to request
    req.user = decoded;
    
    // Create ABAC context for tenant isolation
    req.abacContext = {
      userId: decoded.id,
      userRole: decoded.role,
      clientId: decoded.client_id
    };
    
    next();
  } catch (error) {
    if (error instanceof AuthenticationError) {
      res.status(error.statusCode).json({
        error: {
          code: error.code,
          message: error.message,
          details: error.details
        }
      });
    } else {
      // Handle unexpected errors
      res.status(500).json({
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal server error during authentication',
          details: 'An unexpected error occurred while processing the authentication token'
        }
      });
    }
  }
};

/**
 * Role-based authorization middleware
 * Ensures only users with specified roles can access the endpoint
 */
export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    try {
      // Check if user is authenticated
      if (!req.user) {
        throw new AuthenticationError('User not authenticated');
      }
      
      // Check if user has required role
      if (!allowedRoles.includes(req.user.role)) {
        throw new AuthorizationError(
          'Insufficient permissions to access this resource',
          `Required roles: ${allowedRoles.join(', ')}. User role: ${req.user.role}`
        );
      }
      
      next();
    } catch (error) {
      if (error instanceof AuthenticationError) {
        res.status(error.statusCode).json({
          error: {
            code: error.code,
            message: error.message,
            details: error.details
          }
        });
      } else if (error instanceof AuthorizationError) {
        res.status(error.statusCode).json({
          error: {
            code: error.code,
            message: error.message,
            details: error.details
          }
        });
      } else {
        // Handle unexpected errors
        res.status(500).json({
          error: {
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Internal server error during authorization',
            details: 'An unexpected error occurred while checking user permissions'
          }
        });
      }
    }
  };
};

/**
 * ADMIN-only authorization middleware
 * Convenience middleware for endpoints that require ADMIN role
 */
export const requireAdmin = requireRole([UserRole.ADMIN]);

/**
 * Utility function to extract user from authenticated request
 */
export const getAuthenticatedUser = (req: AuthenticatedRequest): JwtPayload => {
  if (!req.user) {
    throw new AuthenticationError('User not authenticated');
  }
  return req.user;
};
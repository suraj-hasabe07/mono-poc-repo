/**
 * User endpoint authentication and authorization middleware with ABAC support
 * Provides role-based access control with tenant isolation for user management endpoints
 */

import { Request, Response, NextFunction } from 'express';
import { authenticateJWT, requireAdmin, requireRole, AuthenticatedRequest } from './auth';
import { UserRole } from '../models/User';

/**
 * Combined authentication and ADMIN authorization middleware for user endpoints
 * This middleware ensures that:
 * 1. The request has a valid JWT token
 * 2. The user has ADMIN role
 * 3. Proper error responses are returned for unauthorized access
 */
export const authenticateAndAuthorizeAdmin = [
  authenticateJWT,
  requireAdmin
];

/**
 * Authentication middleware for read operations (GET endpoints)
 * Allows ADMIN, MANAGER, and EMPLOYEE roles with tenant isolation
 */
export const authenticateForRead = [
  authenticateJWT,
  requireRole([UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE])
];

/**
 * Authentication middleware for write operations (POST, PUT, DELETE endpoints)
 * Allows ADMIN and MANAGER roles (business rules will handle specific restrictions)
 */
export const authenticateForWrite = [
  authenticateJWT,
  requireRole([UserRole.ADMIN, UserRole.MANAGER])
];

/**
 * Middleware specifically for user CRUD endpoints
 * Enforces ADMIN-only access as per legacy requirements (deprecated)
 * @deprecated Use authenticateForRead or authenticateForWrite instead
 */
export const userEndpointAuth = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  // First authenticate the JWT token
  authenticateJWT(req, res, (authError?: any) => {
    if (authError) {
      // Authentication failed, error response already sent by authenticateJWT
      return;
    }
    
    // Then check for ADMIN role
    requireAdmin(req, res, (authzError?: any) => {
      if (authzError) {
        // Authorization failed, error response already sent by requireAdmin
        return;
      }
      
      // Both authentication and authorization passed
      next();
    });
  });
};

/**
 * Error handler for authentication and authorization failures
 * Ensures consistent error response format across all user endpoints
 */
export const handleAuthError = (error: any, _req: Request, res: Response, next: NextFunction): void => {
  // If response already sent, don't send another
  if (res.headersSent) {
    return next(error);
  }
  
  // Handle authentication errors (401)
  if (error.statusCode === 401) {
    res.status(401).json({
      error: {
        code: 'AUTHENTICATION_ERROR',
        message: error.message || 'Authentication required',
        details: error.details || 'Valid JWT token required to access this resource'
      }
    });
    return;
  }
  
  // Handle authorization errors (403)
  if (error.statusCode === 403) {
    res.status(403).json({
      error: {
        code: 'AUTHORIZATION_ERROR',
        message: error.message || 'Insufficient permissions',
        details: error.details || 'ADMIN role required to access user management endpoints'
      }
    });
    return;
  }
  
  // Handle other errors
  next(error);
};
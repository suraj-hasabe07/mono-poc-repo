import { Request, Response, NextFunction } from 'express';
import { JWTService } from '../services/jwtService';
import { ErrorResponse } from '../types/auth';
import { logger } from '../utils/logger';

/**
 * Middleware to validate JWT tokens and extract user claims
 */
export const authenticateToken = (req: Request, res: Response, next: NextFunction): void => {
  try {
    const authHeader = req.headers.authorization;
    const token = JWTService.extractTokenFromHeader(authHeader);

    if (!token) {
      const errorResponse: ErrorResponse = {
        error: 'UNAUTHORIZED',
        message: 'Access token is required',
        statusCode: 401
      };
      res.status(401).json(errorResponse);
      return;
    }

    // Verify and decode the token
    const claims = JWTService.verifyToken(token);
    
    // Attach user claims to request object
    req.user = claims;
    
    logger.debug(`Authentication successful for user: ${claims.sub}`);
    next();
    
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    
    const errorResponse: ErrorResponse = {
      error: 'UNAUTHORIZED',
      message: error instanceof Error ? error.message : 'Invalid or expired token',
      statusCode: 401
    };
    res.status(401).json(errorResponse);
  }
};

/**
 * Middleware to check if user has required role
 * @param requiredRole - The role required to access the endpoint
 */
export const requireRole = (requiredRole: string) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      if (!req.user) {
        const errorResponse: ErrorResponse = {
          error: 'UNAUTHORIZED',
          message: 'Authentication required',
          statusCode: 401
        };
        res.status(401).json(errorResponse);
        return;
      }

      if (req.user.role !== requiredRole) {
        const errorResponse: ErrorResponse = {
          error: 'FORBIDDEN',
          message: `Access denied. Required role: ${requiredRole}`,
          statusCode: 403
        };
        res.status(403).json(errorResponse);
        return;
      }

      logger.debug(`Role authorization successful for user: ${req.user.sub}, role: ${req.user.role}`);
      next();
      
    } catch (error) {
      logger.error('Role authorization error:', error);
      
      const errorResponse: ErrorResponse = {
        error: 'FORBIDDEN',
        message: 'Access denied',
        statusCode: 403
      };
      res.status(403).json(errorResponse);
    }
  };
};

/**
 * Combined middleware for authentication and ADMIN role requirement
 */
export const requireAdmin = [
  authenticateToken,
  requireRole('ADMIN')
];
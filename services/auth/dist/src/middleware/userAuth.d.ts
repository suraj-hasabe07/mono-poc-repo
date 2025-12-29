/**
 * User endpoint authentication and authorization middleware with ABAC support
 * Provides role-based access control with tenant isolation for user management endpoints
 */
import { Request, Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './auth';
/**
 * Combined authentication and ADMIN authorization middleware for user endpoints
 * This middleware ensures that:
 * 1. The request has a valid JWT token
 * 2. The user has ADMIN role
 * 3. Proper error responses are returned for unauthorized access
 */
export declare const authenticateAndAuthorizeAdmin: ((req: AuthenticatedRequest, res: Response, next: NextFunction) => void)[];
/**
 * Authentication middleware for read operations (GET endpoints)
 * Allows ADMIN, MANAGER, and EMPLOYEE roles with tenant isolation
 */
export declare const authenticateForRead: ((req: AuthenticatedRequest, res: Response, next: NextFunction) => void)[];
/**
 * Authentication middleware for write operations (POST, PUT, DELETE endpoints)
 * Allows ADMIN and MANAGER roles (business rules will handle specific restrictions)
 */
export declare const authenticateForWrite: ((req: AuthenticatedRequest, res: Response, next: NextFunction) => void)[];
/**
 * Middleware specifically for user CRUD endpoints
 * Enforces ADMIN-only access as per legacy requirements (deprecated)
 * @deprecated Use authenticateForRead or authenticateForWrite instead
 */
export declare const userEndpointAuth: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Error handler for authentication and authorization failures
 * Ensures consistent error response format across all user endpoints
 */
export declare const handleAuthError: (error: any, _req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=userAuth.d.ts.map
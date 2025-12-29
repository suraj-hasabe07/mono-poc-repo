/**
 * JWT Authentication Middleware
 * Validates JWT tokens and extracts user information for authorization
 */
import { Request, Response, NextFunction } from 'express';
import { UserRole } from '../models/User';
export declare const JWT_SECRET: string;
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
/**
 * Extended Request interface with user information and ABAC context
 */
export interface AuthenticatedRequest extends Request {
    user?: JwtPayload;
    abacContext?: ABACContext;
}
import { ABACContext } from '../models/User';
/**
 * JWT Authentication Middleware
 * Validates JWT tokens and extracts user information
 */
export declare const authenticateJWT: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Role-based authorization middleware
 * Ensures only users with specified roles can access the endpoint
 */
export declare const requireRole: (allowedRoles: UserRole[]) => (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * ADMIN-only authorization middleware
 * Convenience middleware for endpoints that require ADMIN role
 */
export declare const requireAdmin: (req: AuthenticatedRequest, res: Response, next: NextFunction) => void;
/**
 * Utility function to extract user from authenticated request
 */
export declare const getAuthenticatedUser: (req: AuthenticatedRequest) => JwtPayload;
//# sourceMappingURL=auth.d.ts.map
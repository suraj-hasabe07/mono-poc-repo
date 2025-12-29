"use strict";
/**
 * User endpoint authentication and authorization middleware with ABAC support
 * Provides role-based access control with tenant isolation for user management endpoints
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.handleAuthError = exports.userEndpointAuth = exports.authenticateForWrite = exports.authenticateForRead = exports.authenticateAndAuthorizeAdmin = void 0;
const auth_1 = require("./auth");
const User_1 = require("../models/User");
/**
 * Combined authentication and ADMIN authorization middleware for user endpoints
 * This middleware ensures that:
 * 1. The request has a valid JWT token
 * 2. The user has ADMIN role
 * 3. Proper error responses are returned for unauthorized access
 */
exports.authenticateAndAuthorizeAdmin = [
    auth_1.authenticateJWT,
    auth_1.requireAdmin
];
/**
 * Authentication middleware for read operations (GET endpoints)
 * Allows ADMIN, MANAGER, and EMPLOYEE roles with tenant isolation
 */
exports.authenticateForRead = [
    auth_1.authenticateJWT,
    (0, auth_1.requireRole)([User_1.UserRole.ADMIN, User_1.UserRole.MANAGER, User_1.UserRole.EMPLOYEE])
];
/**
 * Authentication middleware for write operations (POST, PUT, DELETE endpoints)
 * Allows ADMIN and MANAGER roles (business rules will handle specific restrictions)
 */
exports.authenticateForWrite = [
    auth_1.authenticateJWT,
    (0, auth_1.requireRole)([User_1.UserRole.ADMIN, User_1.UserRole.MANAGER])
];
/**
 * Middleware specifically for user CRUD endpoints
 * Enforces ADMIN-only access as per legacy requirements (deprecated)
 * @deprecated Use authenticateForRead or authenticateForWrite instead
 */
const userEndpointAuth = (req, res, next) => {
    // First authenticate the JWT token
    (0, auth_1.authenticateJWT)(req, res, (authError) => {
        if (authError) {
            // Authentication failed, error response already sent by authenticateJWT
            return;
        }
        // Then check for ADMIN role
        (0, auth_1.requireAdmin)(req, res, (authzError) => {
            if (authzError) {
                // Authorization failed, error response already sent by requireAdmin
                return;
            }
            // Both authentication and authorization passed
            next();
        });
    });
};
exports.userEndpointAuth = userEndpointAuth;
/**
 * Error handler for authentication and authorization failures
 * Ensures consistent error response format across all user endpoints
 */
const handleAuthError = (error, _req, res, next) => {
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
exports.handleAuthError = handleAuthError;
//# sourceMappingURL=userAuth.js.map
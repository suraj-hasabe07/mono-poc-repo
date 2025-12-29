"use strict";
/**
 * JWT Authentication Middleware
 * Validates JWT tokens and extracts user information for authorization
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAuthenticatedUser = exports.requireAdmin = exports.requireRole = exports.authenticateJWT = exports.JWT_SECRET = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const errors_1 = require("../types/errors");
const User_1 = require("../models/User");
// JWT secret - in production this should come from environment variables
exports.JWT_SECRET = process.env['JWT_SECRET'] || 'test-secret-key-for-property-testing';
/**
 * JWT Authentication Middleware
 * Validates JWT tokens and extracts user information
 */
const authenticateJWT = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        // Check if Authorization header is present
        if (!authHeader) {
            throw new errors_1.AuthenticationError('Authorization header is required');
        }
        // Check if header follows Bearer token format
        if (!authHeader.startsWith('Bearer ')) {
            throw new errors_1.AuthenticationError('Authorization header must use Bearer token format');
        }
        // Extract token from header
        const token = authHeader.substring(7); // Remove 'Bearer ' prefix
        if (!token || token.trim() === '') {
            throw new errors_1.AuthenticationError('JWT token is required');
        }
        // Verify and decode the JWT token
        let decoded;
        try {
            decoded = jsonwebtoken_1.default.verify(token, exports.JWT_SECRET);
        }
        catch (jwtError) {
            if (jwtError.name === 'TokenExpiredError') {
                throw new errors_1.AuthenticationError('JWT token has expired');
            }
            else if (jwtError.name === 'JsonWebTokenError') {
                throw new errors_1.AuthenticationError('Invalid JWT token');
            }
            else if (jwtError.name === 'NotBeforeError') {
                throw new errors_1.AuthenticationError('JWT token not active yet');
            }
            else {
                throw new errors_1.AuthenticationError('JWT token validation failed');
            }
        }
        // Validate required payload fields
        if (!decoded.id || !decoded.role || !decoded.client_id) {
            throw new errors_1.AuthenticationError('JWT token missing required claims');
        }
        // Validate role is a valid UserRole
        if (!Object.values(User_1.UserRole).includes(decoded.role)) {
            throw new errors_1.AuthenticationError('JWT token contains invalid role');
        }
        // Check token expiration manually (additional safety check)
        const currentTime = Math.floor(Date.now() / 1000);
        if (decoded.exp && decoded.exp < currentTime) {
            throw new errors_1.AuthenticationError('JWT token has expired');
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
    }
    catch (error) {
        if (error instanceof errors_1.AuthenticationError) {
            res.status(error.statusCode).json({
                error: {
                    code: error.code,
                    message: error.message,
                    details: error.details
                }
            });
        }
        else {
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
exports.authenticateJWT = authenticateJWT;
/**
 * Role-based authorization middleware
 * Ensures only users with specified roles can access the endpoint
 */
const requireRole = (allowedRoles) => {
    return (req, res, next) => {
        try {
            // Check if user is authenticated
            if (!req.user) {
                throw new errors_1.AuthenticationError('User not authenticated');
            }
            // Check if user has required role
            if (!allowedRoles.includes(req.user.role)) {
                throw new errors_1.AuthorizationError('Insufficient permissions to access this resource', `Required roles: ${allowedRoles.join(', ')}. User role: ${req.user.role}`);
            }
            next();
        }
        catch (error) {
            if (error instanceof errors_1.AuthenticationError) {
                res.status(error.statusCode).json({
                    error: {
                        code: error.code,
                        message: error.message,
                        details: error.details
                    }
                });
            }
            else if (error instanceof errors_1.AuthorizationError) {
                res.status(error.statusCode).json({
                    error: {
                        code: error.code,
                        message: error.message,
                        details: error.details
                    }
                });
            }
            else {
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
exports.requireRole = requireRole;
/**
 * ADMIN-only authorization middleware
 * Convenience middleware for endpoints that require ADMIN role
 */
exports.requireAdmin = (0, exports.requireRole)([User_1.UserRole.ADMIN]);
/**
 * Utility function to extract user from authenticated request
 */
const getAuthenticatedUser = (req) => {
    if (!req.user) {
        throw new errors_1.AuthenticationError('User not authenticated');
    }
    return req.user;
};
exports.getAuthenticatedUser = getAuthenticatedUser;
//# sourceMappingURL=auth.js.map
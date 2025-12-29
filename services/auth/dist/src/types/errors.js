"use strict";
/**
 * Custom error types for the User CRUD API
 * Provides specific error classes for different failure scenarios
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DuplicateUsernameError = exports.UserNotFoundError = exports.RoleCreationForbiddenError = exports.SelfDeletionForbiddenError = exports.TenantAccessDeniedError = exports.InvalidStateTransitionError = exports.BusinessRuleViolationError = exports.InternalServerError = exports.AuthorizationError = exports.AuthenticationError = exports.ConflictError = exports.NotFoundError = exports.ValidationError = exports.UserApiError = void 0;
/**
 * Base error class for User API errors
 */
class UserApiError extends Error {
    details;
    constructor(message, details) {
        super(message);
        this.details = details;
        this.name = this.constructor.name;
    }
}
exports.UserApiError = UserApiError;
/**
 * Validation error for invalid input data
 * HTTP Status: 400 Bad Request
 */
class ValidationError extends UserApiError {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    constructor(message, details) {
        super(message, details);
    }
}
exports.ValidationError = ValidationError;
/**
 * Resource not found error
 * HTTP Status: 404 Not Found
 */
class NotFoundError extends UserApiError {
    statusCode = 404;
    code = 'NOT_FOUND';
    constructor(message = 'Resource not found', details) {
        super(message, details);
    }
}
exports.NotFoundError = NotFoundError;
/**
 * Conflict error for duplicate resources
 * HTTP Status: 409 Conflict
 */
class ConflictError extends UserApiError {
    statusCode = 409;
    code = 'CONFLICT';
    constructor(message, details) {
        super(message, details);
    }
}
exports.ConflictError = ConflictError;
/**
 * Authentication error for invalid/missing tokens
 * HTTP Status: 401 Unauthorized
 */
class AuthenticationError extends UserApiError {
    statusCode = 401;
    code = 'AUTHENTICATION_ERROR';
    constructor(message = 'Authentication required', details) {
        super(message, details);
    }
}
exports.AuthenticationError = AuthenticationError;
/**
 * Authorization error for insufficient permissions
 * HTTP Status: 403 Forbidden
 */
class AuthorizationError extends UserApiError {
    statusCode = 403;
    code = 'AUTHORIZATION_ERROR';
    constructor(message = 'Insufficient permissions', details) {
        super(message, details);
    }
}
exports.AuthorizationError = AuthorizationError;
/**
 * Internal server error
 * HTTP Status: 500 Internal Server Error
 */
class InternalServerError extends UserApiError {
    statusCode = 500;
    code = 'INTERNAL_SERVER_ERROR';
    constructor(message = 'Internal server error', details) {
        super(message, details);
    }
}
exports.InternalServerError = InternalServerError;
/**
 * Business rule violation error
 * HTTP Status: 422 Unprocessable Entity
 */
class BusinessRuleViolationError extends UserApiError {
    statusCode = 422;
    code = 'BUSINESS_RULE_VIOLATION';
    constructor(message, details) {
        super(message, details);
    }
}
exports.BusinessRuleViolationError = BusinessRuleViolationError;
/**
 * Invalid state transition error
 * HTTP Status: 409 Conflict
 */
class InvalidStateTransitionError extends UserApiError {
    statusCode = 409;
    code = 'INVALID_STATE_TRANSITION';
    constructor(message, details) {
        super(message, details);
    }
}
exports.InvalidStateTransitionError = InvalidStateTransitionError;
/**
 * Tenant access denied error (ABAC violation)
 * HTTP Status: 403 Forbidden
 */
class TenantAccessDeniedError extends UserApiError {
    statusCode = 403;
    code = 'TENANT_ACCESS_DENIED';
    constructor(message = 'Access denied to different tenant resources', details) {
        super(message, details);
    }
}
exports.TenantAccessDeniedError = TenantAccessDeniedError;
/**
 * Self-deletion forbidden error
 * HTTP Status: 422 Unprocessable Entity
 */
class SelfDeletionForbiddenError extends UserApiError {
    statusCode = 422;
    code = 'SELF_DELETION_FORBIDDEN';
    constructor(message = 'Users cannot delete their own account', details) {
        super(message, details);
    }
}
exports.SelfDeletionForbiddenError = SelfDeletionForbiddenError;
/**
 * Role creation forbidden error
 * HTTP Status: 422 Unprocessable Entity
 */
class RoleCreationForbiddenError extends UserApiError {
    statusCode = 422;
    code = 'ROLE_CREATION_FORBIDDEN';
    constructor(message, details) {
        super(message, details);
    }
}
exports.RoleCreationForbiddenError = RoleCreationForbiddenError;
/**
 * User not found error (specific to user operations)
 * HTTP Status: 404 Not Found
 */
class UserNotFoundError extends UserApiError {
    statusCode = 404;
    code = 'USER_NOT_FOUND';
    constructor(message = 'User not found', details) {
        super(message, details);
    }
}
exports.UserNotFoundError = UserNotFoundError;
/**
 * Duplicate username error
 * HTTP Status: 409 Conflict
 */
class DuplicateUsernameError extends UserApiError {
    statusCode = 409;
    code = 'DUPLICATE_USERNAME';
    constructor(message = 'Username already exists', details) {
        super(message, details);
    }
}
exports.DuplicateUsernameError = DuplicateUsernameError;
//# sourceMappingURL=errors.js.map
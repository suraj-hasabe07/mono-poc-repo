/**
 * Custom error types for the User CRUD API
 * Provides specific error classes for different failure scenarios
 */
/**
 * Base error class for User API errors
 */
export declare abstract class UserApiError extends Error {
    readonly details?: string | undefined;
    abstract readonly statusCode: number;
    abstract readonly code: string;
    constructor(message: string, details?: string | undefined);
}
/**
 * Validation error for invalid input data
 * HTTP Status: 400 Bad Request
 */
export declare class ValidationError extends UserApiError {
    readonly statusCode = 400;
    readonly code = "VALIDATION_ERROR";
    constructor(message: string, details?: string);
}
/**
 * Resource not found error
 * HTTP Status: 404 Not Found
 */
export declare class NotFoundError extends UserApiError {
    readonly statusCode = 404;
    readonly code = "NOT_FOUND";
    constructor(message?: string, details?: string);
}
/**
 * Conflict error for duplicate resources
 * HTTP Status: 409 Conflict
 */
export declare class ConflictError extends UserApiError {
    readonly statusCode = 409;
    readonly code = "CONFLICT";
    constructor(message: string, details?: string);
}
/**
 * Authentication error for invalid/missing tokens
 * HTTP Status: 401 Unauthorized
 */
export declare class AuthenticationError extends UserApiError {
    readonly statusCode = 401;
    readonly code = "AUTHENTICATION_ERROR";
    constructor(message?: string, details?: string);
}
/**
 * Authorization error for insufficient permissions
 * HTTP Status: 403 Forbidden
 */
export declare class AuthorizationError extends UserApiError {
    readonly statusCode = 403;
    readonly code = "AUTHORIZATION_ERROR";
    constructor(message?: string, details?: string);
}
/**
 * Internal server error
 * HTTP Status: 500 Internal Server Error
 */
export declare class InternalServerError extends UserApiError {
    readonly statusCode = 500;
    readonly code = "INTERNAL_SERVER_ERROR";
    constructor(message?: string, details?: string);
}
/**
 * Business rule violation error
 * HTTP Status: 422 Unprocessable Entity
 */
export declare class BusinessRuleViolationError extends UserApiError {
    readonly statusCode = 422;
    readonly code = "BUSINESS_RULE_VIOLATION";
    constructor(message: string, details?: string);
}
/**
 * Invalid state transition error
 * HTTP Status: 409 Conflict
 */
export declare class InvalidStateTransitionError extends UserApiError {
    readonly statusCode = 409;
    readonly code = "INVALID_STATE_TRANSITION";
    constructor(message: string, details?: string);
}
/**
 * Tenant access denied error (ABAC violation)
 * HTTP Status: 403 Forbidden
 */
export declare class TenantAccessDeniedError extends UserApiError {
    readonly statusCode = 403;
    readonly code = "TENANT_ACCESS_DENIED";
    constructor(message?: string, details?: string);
}
/**
 * Self-deletion forbidden error
 * HTTP Status: 422 Unprocessable Entity
 */
export declare class SelfDeletionForbiddenError extends UserApiError {
    readonly statusCode = 422;
    readonly code = "SELF_DELETION_FORBIDDEN";
    constructor(message?: string, details?: string);
}
/**
 * Role creation forbidden error
 * HTTP Status: 422 Unprocessable Entity
 */
export declare class RoleCreationForbiddenError extends UserApiError {
    readonly statusCode = 422;
    readonly code = "ROLE_CREATION_FORBIDDEN";
    constructor(message: string, details?: string);
}
/**
 * User not found error (specific to user operations)
 * HTTP Status: 404 Not Found
 */
export declare class UserNotFoundError extends UserApiError {
    readonly statusCode = 404;
    readonly code = "USER_NOT_FOUND";
    constructor(message?: string, details?: string);
}
/**
 * Duplicate username error
 * HTTP Status: 409 Conflict
 */
export declare class DuplicateUsernameError extends UserApiError {
    readonly statusCode = 409;
    readonly code = "DUPLICATE_USERNAME";
    constructor(message?: string, details?: string);
}
//# sourceMappingURL=errors.d.ts.map
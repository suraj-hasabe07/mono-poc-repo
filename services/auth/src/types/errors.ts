/**
 * Custom error types for the User CRUD API
 * Provides specific error classes for different failure scenarios
 */

/**
 * Base error class for User API errors
 */
export abstract class UserApiError extends Error {
  abstract readonly statusCode: number;
  abstract readonly code: string;
  
  constructor(message: string, public readonly details?: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/**
 * Validation error for invalid input data
 * HTTP Status: 400 Bad Request
 */
export class ValidationError extends UserApiError {
  readonly statusCode = 400;
  readonly code = 'VALIDATION_ERROR';

  constructor(message: string, details?: string) {
    super(message, details);
  }
}

/**
 * Resource not found error
 * HTTP Status: 404 Not Found
 */
export class NotFoundError extends UserApiError {
  readonly statusCode = 404;
  readonly code = 'NOT_FOUND';

  constructor(message: string = 'Resource not found', details?: string) {
    super(message, details);
  }
}

/**
 * Conflict error for duplicate resources
 * HTTP Status: 409 Conflict
 */
export class ConflictError extends UserApiError {
  readonly statusCode = 409;
  readonly code = 'CONFLICT';

  constructor(message: string, details?: string) {
    super(message, details);
  }
}

/**
 * Authentication error for invalid/missing tokens
 * HTTP Status: 401 Unauthorized
 */
export class AuthenticationError extends UserApiError {
  readonly statusCode = 401;
  readonly code = 'AUTHENTICATION_ERROR';

  constructor(message: string = 'Authentication required', details?: string) {
    super(message, details);
  }
}

/**
 * Authorization error for insufficient permissions
 * HTTP Status: 403 Forbidden
 */
export class AuthorizationError extends UserApiError {
  readonly statusCode = 403;
  readonly code = 'AUTHORIZATION_ERROR';

  constructor(message: string = 'Insufficient permissions', details?: string) {
    super(message, details);
  }
}

/**
 * Internal server error
 * HTTP Status: 500 Internal Server Error
 */
export class InternalServerError extends UserApiError {
  readonly statusCode = 500;
  readonly code = 'INTERNAL_SERVER_ERROR';

  constructor(message: string = 'Internal server error', details?: string) {
    super(message, details);
  }
}

/**
 * Business rule violation error
 * HTTP Status: 422 Unprocessable Entity
 */
export class BusinessRuleViolationError extends UserApiError {
  readonly statusCode = 422;
  readonly code = 'BUSINESS_RULE_VIOLATION';

  constructor(message: string, details?: string) {
    super(message, details);
  }
}

/**
 * Invalid state transition error
 * HTTP Status: 409 Conflict
 */
export class InvalidStateTransitionError extends UserApiError {
  readonly statusCode = 409;
  readonly code = 'INVALID_STATE_TRANSITION';

  constructor(message: string, details?: string) {
    super(message, details);
  }
}

/**
 * Tenant access denied error (ABAC violation)
 * HTTP Status: 403 Forbidden
 */
export class TenantAccessDeniedError extends UserApiError {
  readonly statusCode = 403;
  readonly code = 'TENANT_ACCESS_DENIED';

  constructor(message: string = 'Access denied to different tenant resources', details?: string) {
    super(message, details);
  }
}

/**
 * Self-deletion forbidden error
 * HTTP Status: 422 Unprocessable Entity
 */
export class SelfDeletionForbiddenError extends UserApiError {
  readonly statusCode = 422;
  readonly code = 'SELF_DELETION_FORBIDDEN';

  constructor(message: string = 'Users cannot delete their own account', details?: string) {
    super(message, details);
  }
}

/**
 * Role creation forbidden error
 * HTTP Status: 422 Unprocessable Entity
 */
export class RoleCreationForbiddenError extends UserApiError {
  readonly statusCode = 422;
  readonly code = 'ROLE_CREATION_FORBIDDEN';

  constructor(message: string, details?: string) {
    super(message, details);
  }
}

/**
 * User not found error (specific to user operations)
 * HTTP Status: 404 Not Found
 */
export class UserNotFoundError extends UserApiError {
  readonly statusCode = 404;
  readonly code = 'USER_NOT_FOUND';

  constructor(message: string = 'User not found', details?: string) {
    super(message, details);
  }
}

/**
 * Duplicate username error
 * HTTP Status: 409 Conflict
 */
export class DuplicateUsernameError extends UserApiError {
  readonly statusCode = 409;
  readonly code = 'DUPLICATE_USERNAME';

  constructor(message: string = 'Username already exists', details?: string) {
    super(message, details);
  }
}
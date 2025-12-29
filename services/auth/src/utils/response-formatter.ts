/**
 * Response formatting utilities for consistent API responses
 * Implements standardized error response format and HTTP status code mapping
 */

import { 
  ValidationError as ValidationErrorType,
  ValidationResult 
} from '../models/User';
import { 
  UserApiError, 
  ValidationError, 
  NotFoundError, 
  ConflictError, 
  AuthenticationError, 
  AuthorizationError, 
  InternalServerError 
} from '../types/errors';

/**
 * HTTP status codes for different response types
 */
export const HTTP_STATUS = {
  // Success codes
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  
  // Client error codes
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  UNPROCESSABLE_ENTITY: 422,
  
  // Server error codes
  INTERNAL_SERVER_ERROR: 500
} as const;

/**
 * Success response wrapper for consistent API responses
 */
export interface SuccessResponse<T = any> {
  data: T;
  status: 'success';
  statusCode: number;
}

/**
 * Error response wrapper for consistent API error responses
 */
export interface ErrorResponseWrapper {
  error: {
    code: string;
    message: string;
    details?: string;
  };
  status: 'error';
  statusCode: number;
}

/**
 * Format a successful response with consistent structure
 * @param data Response data
 * @param statusCode HTTP status code (defaults to 200)
 * @returns Formatted success response
 */
export function formatSuccessResponse<T>(
  data: T, 
  statusCode: number = HTTP_STATUS.OK
): SuccessResponse<T> {
  return {
    data,
    status: 'success',
    statusCode
  };
}

/**
 * Format an error response with consistent structure
 * @param error Error object or message
 * @param statusCode HTTP status code (optional, inferred from error type)
 * @param details Additional error details (optional)
 * @returns Formatted error response
 */
export function formatErrorResponse(
  error: Error | UserApiError | string,
  statusCode?: number,
  details?: string
): ErrorResponseWrapper {
  let code: string;
  let message: string;
  let finalStatusCode: number;
  let errorDetails: string | undefined = details;

  if (error instanceof UserApiError) {
    // Use error's built-in properties
    code = error.code;
    message = error.message;
    finalStatusCode = error.statusCode;
    errorDetails = errorDetails || error.details;
  } else if (error instanceof Error) {
    // Generic Error object
    code = 'INTERNAL_SERVER_ERROR';
    message = error.message || 'An unexpected error occurred';
    finalStatusCode = statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  } else {
    // String error message
    code = 'GENERIC_ERROR';
    message = error;
    finalStatusCode = statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  }

  return {
    error: {
      code,
      message,
      ...(errorDetails && { details: errorDetails })
    },
    status: 'error',
    statusCode: finalStatusCode
  };
}

/**
 * Format validation errors into a detailed error response
 * @param validationResult Validation result with errors
 * @param message Optional custom message (defaults to generic validation message)
 * @returns Formatted validation error response
 */
export function formatValidationErrorResponse(
  validationResult: ValidationResult,
  message: string = 'Validation failed'
): ErrorResponseWrapper {
  const errorDetails = validationResult.errors
    .map(err => `${err.field}: ${err.message}`)
    .join(', ');

  return formatErrorResponse(
    new ValidationError(message, errorDetails),
    HTTP_STATUS.BAD_REQUEST,
    errorDetails
  );
}

/**
 * Aggregate multiple validation errors into a single response
 * @param validationResults Array of validation results
 * @param message Optional custom message
 * @returns Formatted aggregated validation error response
 */
export function formatAggregatedValidationErrors(
  validationResults: ValidationResult[],
  message: string = 'Multiple validation errors occurred'
): ErrorResponseWrapper {
  const allErrors: ValidationErrorType[] = [];
  
  validationResults.forEach(result => {
    if (!result.isValid) {
      allErrors.push(...result.errors);
    }
  });

  const aggregatedResult: ValidationResult = {
    isValid: false,
    errors: allErrors
  };

  return formatValidationErrorResponse(aggregatedResult, message);
}

/**
 * Map error types to appropriate HTTP status codes
 * @param error Error object
 * @returns HTTP status code
 */
export function getStatusCodeForError(error: Error): number {
  if (error instanceof ValidationError) {
    return HTTP_STATUS.BAD_REQUEST;
  }
  if (error instanceof NotFoundError) {
    return HTTP_STATUS.NOT_FOUND;
  }
  if (error instanceof ConflictError) {
    return HTTP_STATUS.CONFLICT;
  }
  if (error instanceof AuthenticationError) {
    return HTTP_STATUS.UNAUTHORIZED;
  }
  if (error instanceof AuthorizationError) {
    return HTTP_STATUS.FORBIDDEN;
  }
  if (error instanceof InternalServerError) {
    return HTTP_STATUS.INTERNAL_SERVER_ERROR;
  }
  
  // Default to internal server error for unknown error types
  return HTTP_STATUS.INTERNAL_SERVER_ERROR;
}

/**
 * Create a standardized error response from any error
 * @param error Error object
 * @param customMessage Optional custom message to override error message
 * @returns Formatted error response
 */
export function createErrorResponse(
  error: Error,
  customMessage?: string
): ErrorResponseWrapper {
  const statusCode = getStatusCodeForError(error);
  const message = customMessage || error.message;
  
  if (error instanceof UserApiError) {
    return formatErrorResponse(error);
  }
  
  return formatErrorResponse(message, statusCode);
}

/**
 * Validation helper to check if response data matches expected schema
 * @param data Response data to validate
 * @param requiredFields Array of required field names
 * @returns Validation result
 */
export function validateResponseSchema(
  data: any,
  requiredFields: string[]
): ValidationResult {
  const errors: ValidationErrorType[] = [];

  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      errors: [{
        field: 'data',
        message: 'Response data must be a valid object',
        value: data
      }]
    };
  }

  // Check for required fields
  requiredFields.forEach(field => {
    if (!(field in data) || data[field] === undefined || data[field] === null) {
      errors.push({
        field,
        message: `Required field '${field}' is missing or null`,
        value: data[field]
      });
    }
  });

  return {
    isValid: errors.length === 0,
    errors
  };
}

/**
 * Format pagination metadata for list responses
 * @param total Total number of items
 * @param page Current page number
 * @param limit Items per page
 * @returns Formatted pagination metadata
 */
export function formatPaginationMetadata(
  total: number,
  page: number,
  limit: number
) {
  const totalPages = Math.ceil(total / limit);
  
  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1
  };
}

/**
 * Content type constants for API responses
 */
export const CONTENT_TYPES = {
  JSON: 'application/json',
  TEXT: 'text/plain',
  HTML: 'text/html'
} as const;

/**
 * Standard headers for API responses
 */
export const STANDARD_HEADERS = {
  'Content-Type': CONTENT_TYPES.JSON,
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'X-XSS-Protection': '1; mode=block'
} as const;
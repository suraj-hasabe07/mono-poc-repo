"use strict";
/**
 * Response formatting utilities for consistent API responses
 * Implements standardized error response format and HTTP status code mapping
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.STANDARD_HEADERS = exports.CONTENT_TYPES = exports.HTTP_STATUS = void 0;
exports.formatSuccessResponse = formatSuccessResponse;
exports.formatErrorResponse = formatErrorResponse;
exports.formatValidationErrorResponse = formatValidationErrorResponse;
exports.formatAggregatedValidationErrors = formatAggregatedValidationErrors;
exports.getStatusCodeForError = getStatusCodeForError;
exports.createErrorResponse = createErrorResponse;
exports.validateResponseSchema = validateResponseSchema;
exports.formatPaginationMetadata = formatPaginationMetadata;
const errors_1 = require("../types/errors");
/**
 * HTTP status codes for different response types
 */
exports.HTTP_STATUS = {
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
};
/**
 * Format a successful response with consistent structure
 * @param data Response data
 * @param statusCode HTTP status code (defaults to 200)
 * @returns Formatted success response
 */
function formatSuccessResponse(data, statusCode = exports.HTTP_STATUS.OK) {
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
function formatErrorResponse(error, statusCode, details) {
    let code;
    let message;
    let finalStatusCode;
    let errorDetails = details;
    if (error instanceof errors_1.UserApiError) {
        // Use error's built-in properties
        code = error.code;
        message = error.message;
        finalStatusCode = error.statusCode;
        errorDetails = errorDetails || error.details;
    }
    else if (error instanceof Error) {
        // Generic Error object
        code = 'INTERNAL_SERVER_ERROR';
        message = error.message || 'An unexpected error occurred';
        finalStatusCode = statusCode || exports.HTTP_STATUS.INTERNAL_SERVER_ERROR;
    }
    else {
        // String error message
        code = 'GENERIC_ERROR';
        message = error;
        finalStatusCode = statusCode || exports.HTTP_STATUS.INTERNAL_SERVER_ERROR;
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
function formatValidationErrorResponse(validationResult, message = 'Validation failed') {
    const errorDetails = validationResult.errors
        .map(err => `${err.field}: ${err.message}`)
        .join(', ');
    return formatErrorResponse(new errors_1.ValidationError(message, errorDetails), exports.HTTP_STATUS.BAD_REQUEST, errorDetails);
}
/**
 * Aggregate multiple validation errors into a single response
 * @param validationResults Array of validation results
 * @param message Optional custom message
 * @returns Formatted aggregated validation error response
 */
function formatAggregatedValidationErrors(validationResults, message = 'Multiple validation errors occurred') {
    const allErrors = [];
    validationResults.forEach(result => {
        if (!result.isValid) {
            allErrors.push(...result.errors);
        }
    });
    const aggregatedResult = {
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
function getStatusCodeForError(error) {
    if (error instanceof errors_1.ValidationError) {
        return exports.HTTP_STATUS.BAD_REQUEST;
    }
    if (error instanceof errors_1.NotFoundError) {
        return exports.HTTP_STATUS.NOT_FOUND;
    }
    if (error instanceof errors_1.ConflictError) {
        return exports.HTTP_STATUS.CONFLICT;
    }
    if (error instanceof errors_1.AuthenticationError) {
        return exports.HTTP_STATUS.UNAUTHORIZED;
    }
    if (error instanceof errors_1.AuthorizationError) {
        return exports.HTTP_STATUS.FORBIDDEN;
    }
    if (error instanceof errors_1.InternalServerError) {
        return exports.HTTP_STATUS.INTERNAL_SERVER_ERROR;
    }
    // Default to internal server error for unknown error types
    return exports.HTTP_STATUS.INTERNAL_SERVER_ERROR;
}
/**
 * Create a standardized error response from any error
 * @param error Error object
 * @param customMessage Optional custom message to override error message
 * @returns Formatted error response
 */
function createErrorResponse(error, customMessage) {
    const statusCode = getStatusCodeForError(error);
    const message = customMessage || error.message;
    if (error instanceof errors_1.UserApiError) {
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
function validateResponseSchema(data, requiredFields) {
    const errors = [];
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
function formatPaginationMetadata(total, page, limit) {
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
exports.CONTENT_TYPES = {
    JSON: 'application/json',
    TEXT: 'text/plain',
    HTML: 'text/html'
};
/**
 * Standard headers for API responses
 */
exports.STANDARD_HEADERS = {
    'Content-Type': exports.CONTENT_TYPES.JSON,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block'
};
//# sourceMappingURL=response-formatter.js.map
/**
 * Response formatting utilities for consistent API responses
 * Implements standardized error response format and HTTP status code mapping
 */
import { ValidationResult } from '../models/User';
import { UserApiError } from '../types/errors';
/**
 * HTTP status codes for different response types
 */
export declare const HTTP_STATUS: {
    readonly OK: 200;
    readonly CREATED: 201;
    readonly NO_CONTENT: 204;
    readonly BAD_REQUEST: 400;
    readonly UNAUTHORIZED: 401;
    readonly FORBIDDEN: 403;
    readonly NOT_FOUND: 404;
    readonly CONFLICT: 409;
    readonly UNPROCESSABLE_ENTITY: 422;
    readonly INTERNAL_SERVER_ERROR: 500;
};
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
export declare function formatSuccessResponse<T>(data: T, statusCode?: number): SuccessResponse<T>;
/**
 * Format an error response with consistent structure
 * @param error Error object or message
 * @param statusCode HTTP status code (optional, inferred from error type)
 * @param details Additional error details (optional)
 * @returns Formatted error response
 */
export declare function formatErrorResponse(error: Error | UserApiError | string, statusCode?: number, details?: string): ErrorResponseWrapper;
/**
 * Format validation errors into a detailed error response
 * @param validationResult Validation result with errors
 * @param message Optional custom message (defaults to generic validation message)
 * @returns Formatted validation error response
 */
export declare function formatValidationErrorResponse(validationResult: ValidationResult, message?: string): ErrorResponseWrapper;
/**
 * Aggregate multiple validation errors into a single response
 * @param validationResults Array of validation results
 * @param message Optional custom message
 * @returns Formatted aggregated validation error response
 */
export declare function formatAggregatedValidationErrors(validationResults: ValidationResult[], message?: string): ErrorResponseWrapper;
/**
 * Map error types to appropriate HTTP status codes
 * @param error Error object
 * @returns HTTP status code
 */
export declare function getStatusCodeForError(error: Error): number;
/**
 * Create a standardized error response from any error
 * @param error Error object
 * @param customMessage Optional custom message to override error message
 * @returns Formatted error response
 */
export declare function createErrorResponse(error: Error, customMessage?: string): ErrorResponseWrapper;
/**
 * Validation helper to check if response data matches expected schema
 * @param data Response data to validate
 * @param requiredFields Array of required field names
 * @returns Validation result
 */
export declare function validateResponseSchema(data: any, requiredFields: string[]): ValidationResult;
/**
 * Format pagination metadata for list responses
 * @param total Total number of items
 * @param page Current page number
 * @param limit Items per page
 * @returns Formatted pagination metadata
 */
export declare function formatPaginationMetadata(total: number, page: number, limit: number): {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};
/**
 * Content type constants for API responses
 */
export declare const CONTENT_TYPES: {
    readonly JSON: "application/json";
    readonly TEXT: "text/plain";
    readonly HTML: "text/html";
};
/**
 * Standard headers for API responses
 */
export declare const STANDARD_HEADERS: {
    readonly 'Content-Type': "application/json";
    readonly 'X-Content-Type-Options': "nosniff";
    readonly 'X-Frame-Options': "DENY";
    readonly 'X-XSS-Protection': "1; mode=block";
};
//# sourceMappingURL=response-formatter.d.ts.map
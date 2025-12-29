/**
 * User data validation utilities
 * Implements comprehensive validation logic for User CRUD operations
 */
import { UserRole, ValidationResult, ValidationError } from '../models/User';
/**
 * Validates a username according to business rules
 * @param username Username to validate
 * @returns Array of validation errors (empty if valid)
 */
export declare function validateUsername(username: any): ValidationError[];
/**
 * Validates a user role according to business rules
 * @param role Role to validate
 * @returns Array of validation errors (empty if valid)
 */
export declare function validateRole(role: any): ValidationError[];
/**
 * Validates a user status according to business rules
 * @param status Status to validate (optional)
 * @returns Array of validation errors (empty if valid)
 */
export declare function validateStatus(status: any): ValidationError[];
/**
 * Validates a UUID string format
 * @param id ID to validate
 * @param fieldName Name of the field being validated
 * @returns Array of validation errors (empty if valid)
 */
export declare function validateUuid(id: any, fieldName?: string): ValidationError[];
/**
 * Validates CreateUserRequest data
 * @param userData User creation data to validate
 * @returns Validation result with all errors
 */
export declare function validateCreateUserRequest(userData: any): ValidationResult;
/**
 * Validates UpdateUserRequest data
 * @param userData User update data to validate
 * @returns Validation result with all errors
 */
export declare function validateUpdateUserRequest(userData: any): ValidationResult;
/**
 * Generates client_id based on user role and business logic (legacy function)
 * @deprecated Use ABAC inheritance model instead - new users inherit creator's client_id
 * @param role User role
 * @returns Generated client_id string
 */
export declare function generateClientId(role: UserRole): string;
/**
 * Validates client_id format for ABAC enforcement
 * @param clientId Client ID to validate
 * @returns Array of validation errors (empty if valid)
 */
export declare function validateClientId(clientId: any): ValidationError[];
/**
 * Checks if a username is unique (requires external username checker)
 * @param username Username to check
 * @param excludeId Optional user ID to exclude from check (for updates)
 * @param usernameChecker Function that checks if username exists
 * @returns Promise resolving to validation result
 */
export declare function validateUsernameUniqueness(username: string, usernameChecker: (username: string, excludeId?: string) => Promise<boolean>, excludeId?: string): Promise<ValidationResult>;
/**
 * Validates pagination parameters
 * @param pagination Pagination parameters to validate
 * @returns Validation result with all errors
 */
export declare function validatePagination(pagination: any): ValidationResult;
//# sourceMappingURL=validation.d.ts.map
/**
 * User entity model and related types for the User CRUD API
 * Based on auth-spec.yaml OpenAPI specification
 */
export declare enum UserRole {
    ADMIN = "ADMIN",
    MANAGER = "MANAGER",
    EMPLOYEE = "EMPLOYEE"
}
export declare enum UserStatus {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE",
    DELETED = "DELETED"
}
/**
 * Core User entity representing a system user
 */
export interface User {
    /** Auto-generated UUID v4 format */
    id: string;
    /** Unique username, 3-50 characters, alphanumeric + underscore */
    username: string;
    /** User role determining access permissions */
    role: UserRole;
    /** Auto-assigned client identifier based on business logic */
    client_id: string;
    /** Current status of the user account */
    status: UserStatus;
    /** User creation timestamp */
    created_at: Date;
    /** Last update timestamp */
    updated_at: Date;
}
/**
 * Request payload for creating a new user
 */
export interface CreateUserRequest {
    /** Required unique username */
    username: string;
    /** Required user role */
    role: UserRole;
    /** Optional status, defaults to ACTIVE */
    status?: UserStatus;
}
/**
 * Request payload for updating an existing user
 * Note: id and client_id are immutable and cannot be modified
 */
export interface UpdateUserRequest {
    /** Optional username update (must remain unique) */
    username?: string;
    /** Optional role update */
    role?: UserRole;
    /** Optional status update */
    status?: UserStatus;
}
/**
 * Pagination parameters for user listing
 */
export interface PaginationParams {
    /** Page number, minimum 1 */
    page: number;
    /** Number of users per page, 1-100 */
    limit: number;
}
/**
 * Pagination metadata included in list responses
 */
export interface PaginationMetadata {
    /** Total number of users */
    total: number;
    /** Current page number */
    page: number;
    /** Number of users per page */
    limit: number;
    /** Total number of pages */
    totalPages: number;
}
/**
 * Response payload for user list operations
 */
export interface UserListResponse {
    /** Array of user objects */
    users: User[];
    /** Pagination metadata */
    pagination: PaginationMetadata;
}
/**
 * Validation error details
 */
export interface ValidationError {
    /** Field name that failed validation */
    field: string;
    /** Human-readable error message */
    message: string;
    /** Optional value that caused the error */
    value?: any;
}
/**
 * Validation result containing errors if any
 */
export interface ValidationResult {
    /** Whether validation passed */
    isValid: boolean;
    /** Array of validation errors */
    errors: ValidationError[];
}
/**
 * Standard error response format
 */
export interface ErrorResponse {
    error: {
        /** Error code for programmatic handling */
        code: string;
        /** Human-readable error description */
        message: string;
        /** Additional context or validation details */
        details?: string;
    };
}
/**
 * ABAC (Attribute-Based Access Control) context for tenant isolation
 */
export interface ABACContext {
    /** User ID making the request */
    userId: string;
    /** User role for permission checking */
    userRole: UserRole;
    /** Client ID (tenant) for isolation enforcement */
    clientId: string;
    /** Target user ID for operations (optional) */
    targetUserId?: string;
    /** Target client ID for cross-tenant validation (optional) */
    targetClientId?: string;
}
/**
 * Business rule validation result
 */
export interface BusinessRuleResult {
    /** Whether the business rule validation passed */
    isValid: boolean;
    /** Error code if validation failed */
    errorCode?: string;
    /** Human-readable error message */
    message?: string;
    /** Additional details about the violation */
    details?: string;
}
/**
 * User lifecycle state transition validation
 */
export interface LifecycleTransition {
    /** Current user status */
    currentStatus: UserStatus;
    /** Desired new status */
    newStatus: UserStatus;
    /** Whether this transition is valid */
    isValid: boolean;
    /** Error message if transition is invalid */
    errorMessage?: string;
}
//# sourceMappingURL=User.d.ts.map
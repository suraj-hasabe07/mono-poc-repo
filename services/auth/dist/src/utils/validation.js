"use strict";
/**
 * User data validation utilities
 * Implements comprehensive validation logic for User CRUD operations
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateUsername = validateUsername;
exports.validateRole = validateRole;
exports.validateStatus = validateStatus;
exports.validateUuid = validateUuid;
exports.validateCreateUserRequest = validateCreateUserRequest;
exports.validateUpdateUserRequest = validateUpdateUserRequest;
exports.generateClientId = generateClientId;
exports.validateClientId = validateClientId;
exports.validateUsernameUniqueness = validateUsernameUniqueness;
exports.validatePagination = validatePagination;
const User_1 = require("../models/User");
/**
 * Validates a username according to business rules
 * @param username Username to validate
 * @returns Array of validation errors (empty if valid)
 */
function validateUsername(username) {
    const errors = [];
    // Check if username is provided
    if (username === undefined || username === null) {
        errors.push({
            field: 'username',
            message: 'Username is required',
            value: username
        });
        return errors;
    }
    // Check if username is a string
    if (typeof username !== 'string') {
        errors.push({
            field: 'username',
            message: 'Username must be a string',
            value: username
        });
        return errors;
    }
    // Check length constraints (3-50 characters)
    if (username.length < 3) {
        errors.push({
            field: 'username',
            message: 'Username must be at least 3 characters long',
            value: username
        });
    }
    if (username.length > 50) {
        errors.push({
            field: 'username',
            message: 'Username must not exceed 50 characters',
            value: username
        });
    }
    // Check format (alphanumeric + underscore only)
    if (!/^[a-zA-Z0-9_]+$/.test(username)) {
        errors.push({
            field: 'username',
            message: 'Username can only contain letters, numbers, and underscores',
            value: username
        });
    }
    return errors;
}
/**
 * Validates a user role according to business rules
 * @param role Role to validate
 * @returns Array of validation errors (empty if valid)
 */
function validateRole(role) {
    const errors = [];
    // Check if role is provided
    if (role === undefined || role === null) {
        errors.push({
            field: 'role',
            message: 'Role is required',
            value: role
        });
        return errors;
    }
    // Check if role is a valid enum value
    if (!Object.values(User_1.UserRole).includes(role)) {
        errors.push({
            field: 'role',
            message: `Role must be one of: ${Object.values(User_1.UserRole).join(', ')}`,
            value: role
        });
    }
    return errors;
}
/**
 * Validates a user status according to business rules
 * @param status Status to validate (optional)
 * @returns Array of validation errors (empty if valid)
 */
function validateStatus(status) {
    const errors = [];
    // Status is optional, so undefined is valid
    if (status === undefined || status === null) {
        return errors;
    }
    // Check if status is a valid enum value
    if (!Object.values(User_1.UserStatus).includes(status)) {
        errors.push({
            field: 'status',
            message: `Status must be one of: ${Object.values(User_1.UserStatus).join(', ')}`,
            value: status
        });
    }
    return errors;
}
/**
 * Validates a UUID string format
 * @param id ID to validate
 * @param fieldName Name of the field being validated
 * @returns Array of validation errors (empty if valid)
 */
function validateUuid(id, fieldName = 'id') {
    const errors = [];
    if (id === undefined || id === null) {
        errors.push({
            field: fieldName,
            message: `${fieldName} is required`,
            value: id
        });
        return errors;
    }
    if (typeof id !== 'string') {
        errors.push({
            field: fieldName,
            message: `${fieldName} must be a string`,
            value: id
        });
        return errors;
    }
    // UUID v4 format validation
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
        errors.push({
            field: fieldName,
            message: `${fieldName} must be a valid UUID format`,
            value: id
        });
    }
    return errors;
}
/**
 * Validates CreateUserRequest data
 * @param userData User creation data to validate
 * @returns Validation result with all errors
 */
function validateCreateUserRequest(userData) {
    const errors = [];
    // Check if userData is provided and is an object
    if (!userData || typeof userData !== 'object') {
        return {
            isValid: false,
            errors: [{
                    field: 'request',
                    message: 'Request body must be a valid object',
                    value: userData
                }]
        };
    }
    // Validate required fields
    errors.push(...validateUsername(userData.username));
    errors.push(...validateRole(userData.role));
    // Validate optional status field
    errors.push(...validateStatus(userData.status));
    // Check for unexpected fields that might indicate attempts to set immutable fields
    const allowedFields = ['username', 'role', 'status'];
    const providedFields = Object.keys(userData);
    const unexpectedFields = providedFields.filter(field => !allowedFields.includes(field));
    if (unexpectedFields.length > 0) {
        errors.push({
            field: 'request',
            message: `Unexpected fields provided: ${unexpectedFields.join(', ')}. Only username, role, and status are allowed for user creation.`,
            value: unexpectedFields
        });
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
/**
 * Validates UpdateUserRequest data
 * @param userData User update data to validate
 * @returns Validation result with all errors
 */
function validateUpdateUserRequest(userData) {
    const errors = [];
    // Check if userData is provided and is an object
    if (!userData || typeof userData !== 'object') {
        return {
            isValid: false,
            errors: [{
                    field: 'request',
                    message: 'Request body must be a valid object',
                    value: userData
                }]
        };
    }
    // Check if at least one field is provided for update
    const allowedFields = ['username', 'role', 'status'];
    const providedFields = Object.keys(userData).filter(field => allowedFields.includes(field));
    if (providedFields.length === 0) {
        errors.push({
            field: 'request',
            message: 'At least one field (username, role, or status) must be provided for update',
            value: userData
        });
    }
    // Validate provided fields (all are optional for updates)
    if (userData.username !== undefined) {
        errors.push(...validateUsername(userData.username));
    }
    if (userData.role !== undefined) {
        errors.push(...validateRole(userData.role));
    }
    if (userData.status !== undefined) {
        errors.push(...validateStatus(userData.status));
    }
    // Check for immutable fields that cannot be updated
    const immutableFields = ['id', 'client_id', 'created_at', 'updated_at'];
    const attemptedImmutableFields = Object.keys(userData).filter(field => immutableFields.includes(field));
    if (attemptedImmutableFields.length > 0) {
        errors.push({
            field: 'request',
            message: `Cannot modify immutable fields: ${attemptedImmutableFields.join(', ')}`,
            value: attemptedImmutableFields
        });
    }
    // Check for other unexpected fields
    const allKnownFields = [...allowedFields, ...immutableFields];
    const unexpectedFields = Object.keys(userData).filter(field => !allKnownFields.includes(field));
    if (unexpectedFields.length > 0) {
        errors.push({
            field: 'request',
            message: `Unexpected fields provided: ${unexpectedFields.join(', ')}`,
            value: unexpectedFields
        });
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
/**
 * Generates client_id based on user role and business logic (legacy function)
 * @deprecated Use ABAC inheritance model instead - new users inherit creator's client_id
 * @param role User role
 * @returns Generated client_id string
 */
function generateClientId(role) {
    // Business logic for client_id assignment based on role
    const prefix = {
        [User_1.UserRole.ADMIN]: 'ADM',
        [User_1.UserRole.MANAGER]: 'MGR',
        [User_1.UserRole.EMPLOYEE]: 'EMP'
    }[role];
    // Generate timestamp component (base36 for shorter string)
    const timestamp = Date.now().toString(36).toUpperCase();
    // Generate random component for uniqueness
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
}
/**
 * Validates client_id format for ABAC enforcement
 * @param clientId Client ID to validate
 * @returns Array of validation errors (empty if valid)
 */
function validateClientId(clientId) {
    const errors = [];
    if (clientId === undefined || clientId === null) {
        errors.push({
            field: 'client_id',
            message: 'Client ID is required',
            value: clientId
        });
        return errors;
    }
    if (typeof clientId !== 'string') {
        errors.push({
            field: 'client_id',
            message: 'Client ID must be a string',
            value: clientId
        });
        return errors;
    }
    if (clientId.trim().length === 0) {
        errors.push({
            field: 'client_id',
            message: 'Client ID cannot be empty',
            value: clientId
        });
    }
    return errors;
}
/**
 * Checks if a username is unique (requires external username checker)
 * @param username Username to check
 * @param excludeId Optional user ID to exclude from check (for updates)
 * @param usernameChecker Function that checks if username exists
 * @returns Promise resolving to validation result
 */
async function validateUsernameUniqueness(username, usernameChecker, excludeId) {
    const errors = [];
    try {
        const exists = await usernameChecker(username, excludeId);
        if (exists) {
            errors.push({
                field: 'username',
                message: 'Username already exists',
                value: username
            });
        }
    }
    catch (error) {
        errors.push({
            field: 'username',
            message: 'Unable to verify username uniqueness',
            value: username
        });
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
/**
 * Validates pagination parameters
 * @param pagination Pagination parameters to validate
 * @returns Validation result with all errors
 */
function validatePagination(pagination) {
    const errors = [];
    if (!pagination || typeof pagination !== 'object') {
        return {
            isValid: false,
            errors: [{
                    field: 'pagination',
                    message: 'Pagination parameters must be a valid object',
                    value: pagination
                }]
        };
    }
    // Validate page parameter
    if (pagination.page === undefined || pagination.page === null) {
        errors.push({
            field: 'page',
            message: 'Page number is required',
            value: pagination.page
        });
    }
    else if (!Number.isInteger(pagination.page) || pagination.page < 1) {
        errors.push({
            field: 'page',
            message: 'Page number must be a positive integer starting from 1',
            value: pagination.page
        });
    }
    // Validate limit parameter
    if (pagination.limit === undefined || pagination.limit === null) {
        errors.push({
            field: 'limit',
            message: 'Limit is required',
            value: pagination.limit
        });
    }
    else if (!Number.isInteger(pagination.limit) || pagination.limit < 1 || pagination.limit > 100) {
        errors.push({
            field: 'limit',
            message: 'Limit must be an integer between 1 and 100',
            value: pagination.limit
        });
    }
    return {
        isValid: errors.length === 0,
        errors
    };
}
//# sourceMappingURL=validation.js.map
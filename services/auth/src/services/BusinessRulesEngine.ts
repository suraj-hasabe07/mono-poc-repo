/**
 * Business Rules Engine
 * Enforces comprehensive business rules for user management operations
 */

import { User, UserRole, CreateUserRequest, UpdateUserRequest, BusinessRuleResult } from '../models/User';
import { 
  BusinessRuleViolationError, 
  SelfDeletionForbiddenError, 
  RoleCreationForbiddenError 
} from '../types/errors';

/**
 * Business Rules Engine class for rule validation and enforcement
 */
export class BusinessRulesEngine {
  /**
   * Validate user creation business rules
   * 
   * @param creator User creating the new user
   * @param newUserData Data for the new user
   * @returns BusinessRuleResult with validation outcome
   */
  validateUserCreation(creator: User, newUserData: CreateUserRequest): BusinessRuleResult {
    // Rule: MANAGER cannot create ADMIN users
    if (creator.role === UserRole.MANAGER && newUserData.role === UserRole.ADMIN) {
      return {
        isValid: false,
        errorCode: 'ROLE_CREATION_FORBIDDEN',
        message: 'MANAGER users cannot create ADMIN users',
        details: 'Role escalation not permitted: MANAGER attempting to create ADMIN user'
      };
    }

    // Rule: EMPLOYEE cannot create any users
    if (creator.role === UserRole.EMPLOYEE) {
      return {
        isValid: false,
        errorCode: 'AUTHORIZATION_ERROR',
        message: 'EMPLOYEE users cannot create users',
        details: 'EMPLOYEE role has read-only access and cannot perform create operations'
      };
    }

    return { isValid: true };
  }

  /**
   * Validate user update business rules
   * 
   * @param requestor User requesting the update
   * @param targetUser User being updated
   * @param updateData Update data
   * @returns BusinessRuleResult with validation outcome
   */
  validateUserUpdate(requestor: User, targetUser: User, updateData: UpdateUserRequest): BusinessRuleResult {
    // Rule: MANAGER cannot promote users to ADMIN
    if (requestor.role === UserRole.MANAGER && updateData.role === UserRole.ADMIN) {
      return {
        isValid: false,
        errorCode: 'ROLE_CREATION_FORBIDDEN',
        message: 'MANAGER users cannot promote users to ADMIN role',
        details: 'Role escalation not permitted: MANAGER attempting to promote user to ADMIN'
      };
    }

    // Rule: EMPLOYEE cannot update any users
    if (requestor.role === UserRole.EMPLOYEE) {
      return {
        isValid: false,
        errorCode: 'AUTHORIZATION_ERROR',
        message: 'EMPLOYEE users cannot update users',
        details: 'EMPLOYEE role has read-only access and cannot perform update operations'
      };
    }

    // Rule: Users can only update users within their role hierarchy
    if (requestor.role === UserRole.MANAGER && targetUser.role === UserRole.ADMIN) {
      return {
        isValid: false,
        errorCode: 'AUTHORIZATION_ERROR',
        message: 'MANAGER users cannot update ADMIN users',
        details: 'Insufficient permissions: MANAGER cannot modify users with higher privileges'
      };
    }

    return { isValid: true };
  }

  /**
   * Validate user deletion business rules
   * 
   * @param requestor User requesting the deletion
   * @param targetUser User being deleted
   * @returns BusinessRuleResult with validation outcome
   */
  validateUserDeletion(requestor: User, targetUser: User): BusinessRuleResult {
    // Rule: ADMIN cannot delete their own account
    if (requestor.id === targetUser.id && requestor.role === UserRole.ADMIN) {
      return {
        isValid: false,
        errorCode: 'SELF_DELETION_FORBIDDEN',
        message: 'ADMIN users cannot delete their own account',
        details: 'Self-deletion prevention: ADMIN users must be deleted by another ADMIN'
      };
    }

    // Rule: EMPLOYEE cannot delete any users
    if (requestor.role === UserRole.EMPLOYEE) {
      return {
        isValid: false,
        errorCode: 'AUTHORIZATION_ERROR',
        message: 'EMPLOYEE users cannot delete users',
        details: 'EMPLOYEE role has read-only access and cannot perform delete operations'
      };
    }

    // Rule: MANAGER cannot delete ADMIN users
    if (requestor.role === UserRole.MANAGER && targetUser.role === UserRole.ADMIN) {
      return {
        isValid: false,
        errorCode: 'AUTHORIZATION_ERROR',
        message: 'MANAGER users cannot delete ADMIN users',
        details: 'Insufficient permissions: MANAGER cannot delete users with higher privileges'
      };
    }

    return { isValid: true };
  }

  /**
   * Validate immutable field modification attempts
   * 
   * @param updateData Update data to validate
   * @returns BusinessRuleResult with validation outcome
   */
  validateImmutableFields(updateData: any): BusinessRuleResult {
    const immutableFields = ['id', 'client_id', 'created_at'];
    const attemptedFields = immutableFields.filter(field => field in updateData);

    if (attemptedFields.length > 0) {
      return {
        isValid: false,
        errorCode: 'VALIDATION_ERROR',
        message: 'Cannot modify immutable fields',
        details: `Attempted to modify immutable fields: ${attemptedFields.join(', ')}`
      };
    }

    return { isValid: true };
  }

  /**
   * Enforce business rule with exception throwing
   * 
   * @param result Business rule validation result
   * @throws Appropriate business rule exception if validation failed
   */
  enforceRule(result: BusinessRuleResult): void {
    if (!result.isValid) {
      switch (result.errorCode) {
        case 'SELF_DELETION_FORBIDDEN':
          throw new SelfDeletionForbiddenError(result.message!, result.details);
        case 'ROLE_CREATION_FORBIDDEN':
          throw new RoleCreationForbiddenError(result.message!, result.details);
        default:
          throw new BusinessRuleViolationError(result.message!, result.details);
      }
    }
  }

  /**
   * Validate all business rules for user creation
   * 
   * @param creator User creating the new user
   * @param newUserData Data for the new user
   * @throws Appropriate exception if any rule is violated
   */
  enforceCreationRules(creator: User, newUserData: CreateUserRequest): void {
    const result = this.validateUserCreation(creator, newUserData);
    this.enforceRule(result);
  }

  /**
   * Validate all business rules for user update
   * 
   * @param requestor User requesting the update
   * @param targetUser User being updated
   * @param updateData Update data
   * @throws Appropriate exception if any rule is violated
   */
  enforceUpdateRules(requestor: User, targetUser: User, updateData: UpdateUserRequest): void {
    // Check immutable fields first
    const immutableResult = this.validateImmutableFields(updateData);
    this.enforceRule(immutableResult);

    // Check update-specific rules
    const updateResult = this.validateUserUpdate(requestor, targetUser, updateData);
    this.enforceRule(updateResult);
  }

  /**
   * Validate all business rules for user deletion
   * 
   * @param requestor User requesting the deletion
   * @param targetUser User being deleted
   * @throws Appropriate exception if any rule is violated
   */
  enforceDeletionRules(requestor: User, targetUser: User): void {
    const result = this.validateUserDeletion(requestor, targetUser);
    this.enforceRule(result);
  }

  /**
   * Check if a user can perform a specific operation on another user
   * 
   * @param requestor User requesting the operation
   * @param targetUser User being operated on
   * @param operation Operation being performed
   * @returns true if operation is allowed
   */
  canPerformOperation(requestor: User, targetUser: User, operation: string): boolean {
    try {
      switch (operation) {
        case 'delete':
          this.enforceDeletionRules(requestor, targetUser);
          return true;
        case 'update':
          // For update, we can't validate without the actual update data
          // This is a simplified check for role hierarchy
          if (requestor.role === UserRole.EMPLOYEE) return false;
          if (requestor.role === UserRole.MANAGER && targetUser.role === UserRole.ADMIN) return false;
          return true;
        default:
          return true;
      }
    } catch {
      return false;
    }
  }
}
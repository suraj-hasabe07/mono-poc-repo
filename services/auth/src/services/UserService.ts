/**
 * Enhanced User Service implementation with ABAC, lifecycle management, and business rules
 * Handles CRUD operations with tenant isolation, state machine validation, and comprehensive business rule enforcement
 */

/**
 * Simple UUID v4 generator for development
 * In production, would use crypto.randomUUID() or uuid package
 */
function generateUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

import { 
  User, 
  CreateUserRequest, 
  UpdateUserRequest, 
  UserListResponse, 
  PaginationParams,
  ValidationResult,
  UserStatus,
  ABACContext
} from '../models/User';
import { UserService as IUserService } from '../interfaces/UserService';
import { UserRepository } from '../interfaces/UserRepository';
import { 
  ValidationError, 
  UserNotFoundError,
  DuplicateUsernameError
} from '../types/errors';
import {
  validateCreateUserRequest,
  validateUpdateUserRequest,
  validatePagination
} from '../utils/validation';
import { ABACEnforcer } from './ABACEnforcer';
import { UserLifecycleManager } from './UserLifecycleManager';
import { BusinessRulesEngine } from './BusinessRulesEngine';

/**
 * Enhanced implementation of UserService interface with ABAC, lifecycle, and business rules
 * Provides comprehensive business logic layer for secure user management operations
 */
export class UserService implements IUserService {
  private readonly abacEnforcer: ABACEnforcer;
  private readonly lifecycleManager: UserLifecycleManager;
  private readonly businessRules: BusinessRulesEngine;

  constructor(private readonly userRepository: UserRepository) {
    this.abacEnforcer = new ABACEnforcer();
    this.lifecycleManager = new UserLifecycleManager();
    this.businessRules = new BusinessRulesEngine();
  }

  /**
   * Create a new user with auto-generated ID and client_id within ABAC context
   * @param userData User creation data
   * @param creatorContext ABAC context of the user creating the new user
   * @returns Promise resolving to created user
   * @throws ValidationError for invalid data
   * @throws ConflictError for duplicate username
   * @throws BusinessRuleViolationError for business rule violations
   */
  async createUser(userData: CreateUserRequest, creatorContext: ABACContext): Promise<User> {
    // Enforce ABAC access control for create operation
    this.abacEnforcer.enforceAccess(creatorContext, 'create');

    // Validate input data structure and format
    const validation = this.validateUserData(userData);
    if (!validation.isValid) {
      const errorDetails = validation.errors.map(e => `${e.field}: ${e.message}`).join(', ');
      throw new ValidationError('Invalid user data', errorDetails);
    }

    // Validate lifecycle constraints for creation
    this.lifecycleManager.validateCreationStatus(userData.status);

    // Get creator user for business rule validation
    const creator = await this.userRepository.findById(creatorContext.userId, creatorContext.clientId);
    if (!creator) {
      throw new UserNotFoundError('Creator user not found');
    }

    // Validate business rules for user creation
    this.businessRules.enforceCreationRules(creator, userData);

    // Check username uniqueness within tenant
    const usernameExists = await this.userRepository.usernameExists(
      userData.username, 
      creatorContext.clientId
    );
    
    if (usernameExists) {
      throw new DuplicateUsernameError(`Username '${userData.username}' already exists in tenant`);
    }

    // Generate auto-assigned fields
    const id = generateUuid();
    const client_id = this.generateClientId(creatorContext.clientId); // Inherit creator's tenant
    const now = new Date();

    // Create user entity with all required fields
    const user: User = {
      id,
      username: userData.username,
      role: userData.role,
      client_id,
      status: userData.status || this.lifecycleManager.getDefaultStatus(),
      created_at: now,
      updated_at: now
    };

    // Save to repository
    return await this.userRepository.save(user);
  }

  /**
   * Retrieve a user by their ID within ABAC context (tenant-scoped)
   * @param id User ID (UUID format)
   * @param requestorContext ABAC context of the requesting user
   * @returns Promise resolving to user or null if not found or different tenant
   */
  async getUserById(id: string, requestorContext: ABACContext): Promise<User | null> {
    // Enforce ABAC access control for read operation
    this.abacEnforcer.enforceAccess(requestorContext, 'read');

    // Get user within same tenant only
    return await this.userRepository.findById(id, requestorContext.clientId);
  }

  /**
   * Retrieve all users with pagination within ABAC context (tenant-scoped)
   * @param pagination Pagination parameters
   * @param requestorContext ABAC context of the requesting user
   * @param statusFilter Optional status filter
   * @returns Promise resolving to paginated user list within same tenant
   */
  async getAllUsers(pagination: PaginationParams, requestorContext: ABACContext, statusFilter?: UserStatus): Promise<UserListResponse> {
    // Enforce ABAC access control for list operation
    this.abacEnforcer.enforceAccess(requestorContext, 'list');

    // Validate pagination parameters
    const validation = validatePagination(pagination);
    if (!validation.isValid) {
      const errorDetails = validation.errors.map(e => `${e.field}: ${e.message}`).join(', ');
      throw new ValidationError('Invalid pagination parameters', errorDetails);
    }

    // Calculate offset for pagination
    const offset = (pagination.page - 1) * pagination.limit;

    // Get users and total count within same tenant
    const [users, total] = await Promise.all([
      this.userRepository.findAll(requestorContext.clientId, offset, pagination.limit, statusFilter),
      this.userRepository.count(requestorContext.clientId, statusFilter)
    ]);

    // Calculate pagination metadata
    const totalPages = Math.ceil(total / pagination.limit);

    return {
      users,
      pagination: {
        total,
        page: pagination.page,
        limit: pagination.limit,
        totalPages
      }
    };
  }

  /**
   * Update an existing user within ABAC context (tenant-scoped)
   * @param id User ID to update
   * @param userData Update data
   * @param requestorContext ABAC context of the requesting user
   * @returns Promise resolving to updated user
   * @throws ValidationError for invalid data or immutable field modification
   * @throws NotFoundError if user doesn't exist or is in different tenant
   * @throws ConflictError for duplicate username
   * @throws BusinessRuleViolationError for business rule violations
   * @throws InvalidStateTransitionError for invalid lifecycle transitions
   */
  async updateUser(id: string, userData: UpdateUserRequest, requestorContext: ABACContext): Promise<User> {
    // Enforce ABAC access control for update operation
    this.abacEnforcer.enforceAccess(requestorContext, 'update');

    // Validate input data structure and format
    const validation = validateUpdateUserRequest(userData);
    if (!validation.isValid) {
      const errorDetails = validation.errors.map(e => `${e.field}: ${e.message}`).join(', ');
      throw new ValidationError('Invalid update data', errorDetails);
    }

    // Check if user exists within same tenant
    const existingUser = await this.userRepository.findById(id, requestorContext.clientId);
    if (!existingUser) {
      throw new UserNotFoundError(`User with id ${id} not found in tenant`);
    }

    // Check if user can be modified based on lifecycle state
    if (!this.lifecycleManager.canModifyUser(existingUser.status)) {
      throw new ValidationError('Cannot modify user in DELETED state');
    }

    // Get requestor user for business rule validation
    const requestor = await this.userRepository.findById(requestorContext.userId, requestorContext.clientId);
    if (!requestor) {
      throw new UserNotFoundError('Requestor user not found');
    }

    // Validate business rules for user update
    this.businessRules.enforceUpdateRules(requestor, existingUser, userData);

    // Validate lifecycle state transition if status is being updated
    if (userData.status !== undefined && userData.status !== existingUser.status) {
      this.lifecycleManager.validateTransition(existingUser.status, userData.status);
    }

    // Check username uniqueness within tenant if username is being updated
    if (userData.username && userData.username !== existingUser.username) {
      const usernameExists = await this.userRepository.usernameExists(
        userData.username,
        requestorContext.clientId,
        id // Exclude current user from uniqueness check
      );
      
      if (usernameExists) {
        throw new DuplicateUsernameError(`Username '${userData.username}' already exists in tenant`);
      }
    }

    // Prepare update data with only mutable fields
    const updateData: Partial<User> = {
      updated_at: new Date()
    };

    // Only include fields that are actually being updated
    if (userData.username !== undefined) {
      updateData.username = userData.username;
    }
    if (userData.role !== undefined) {
      updateData.role = userData.role;
    }
    if (userData.status !== undefined) {
      updateData.status = userData.status;
    }

    // Update in repository
    return await this.userRepository.update(id, updateData, requestorContext.clientId);
  }

  /**
   * Delete a user by their ID within ABAC context (sets status to DELETED)
   * @param id User ID to delete
   * @param requestorContext ABAC context of the requesting user
   * @returns Promise resolving when deletion is complete
   * @throws NotFoundError if user doesn't exist or is in different tenant
   * @throws SelfDeletionForbiddenError if ADMIN tries to delete themselves
   * @throws BusinessRuleViolationError for other business rule violations
   */
  async deleteUser(id: string, requestorContext: ABACContext): Promise<void> {
    // Enforce ABAC access control for delete operation
    this.abacEnforcer.enforceAccess(requestorContext, 'delete');

    // Check if user exists within same tenant
    const targetUser = await this.userRepository.findById(id, requestorContext.clientId);
    if (!targetUser) {
      throw new UserNotFoundError(`User with id ${id} not found in tenant`);
    }

    // Get requestor user for business rule validation
    const requestor = await this.userRepository.findById(requestorContext.userId, requestorContext.clientId);
    if (!requestor) {
      throw new UserNotFoundError('Requestor user not found');
    }

    // Validate business rules for user deletion
    this.businessRules.enforceDeletionRules(requestor, targetUser);

    // Perform deletion (sets status to DELETED)
    const deleted = await this.userRepository.delete(id, requestorContext.clientId);
    if (!deleted) {
      throw new UserNotFoundError(`User with id ${id} not found in tenant`);
    }
  }

  /**
   * Validate user data against business rules
   * @param userData User data to validate
   * @returns Validation result with errors if any
   */
  validateUserData(userData: any): ValidationResult {
    return validateCreateUserRequest(userData);
  }

  /**
   * Validate business rules for user operations
   * @param operation Operation being performed
   * @param requestor User performing the operation
   * @param target Optional target user for the operation
   * @returns Validation result with errors if any
   */
  validateBusinessRules(operation: string, requestor: User, target?: User): ValidationResult {
    try {
      switch (operation) {
        case 'create':
          // For create operations, target would be the new user data
          return { isValid: true, errors: [] };
        case 'update':
          if (!target) {
            return { isValid: false, errors: [{ field: 'target', message: 'Target user required for update validation' }] };
          }
          const updateResult = this.businessRules.validateUserUpdate(requestor, target, {});
          return { isValid: updateResult.isValid, errors: updateResult.isValid ? [] : [{ field: 'business_rule', message: updateResult.message || 'Business rule violation' }] };
        case 'delete':
          if (!target) {
            return { isValid: false, errors: [{ field: 'target', message: 'Target user required for delete validation' }] };
          }
          const deleteResult = this.businessRules.validateUserDeletion(requestor, target);
          return { isValid: deleteResult.isValid, errors: deleteResult.isValid ? [] : [{ field: 'business_rule', message: deleteResult.message || 'Business rule violation' }] };
        default:
          return { isValid: true, errors: [] };
      }
    } catch (error) {
      return { isValid: false, errors: [{ field: 'business_rule', message: error instanceof Error ? error.message : 'Unknown business rule error' }] };
    }
  }

  /**
   * Validate user lifecycle state transitions
   * @param currentStatus Current user status
   * @param newStatus Desired new status
   * @returns Validation result with errors if any
   */
  validateLifecycleTransition(currentStatus: UserStatus, newStatus: UserStatus): ValidationResult {
    try {
      const isValid = this.lifecycleManager.validateTransition(currentStatus, newStatus);
      return { isValid, errors: [] };
    } catch (error) {
      return { 
        isValid: false, 
        errors: [{ 
          field: 'status', 
          message: error instanceof Error ? error.message : 'Invalid lifecycle transition' 
        }] 
      };
    }
  }

  /**
   * Generate client_id based on creator's tenant (ABAC inheritance)
   * @param creatorClientId Creator's client_id (tenant)
   * @returns Generated client_id string (inherits creator's tenant)
   */
  generateClientId(creatorClientId: string): string {
    // In ABAC model, new users inherit creator's tenant
    return creatorClientId;
  }
}
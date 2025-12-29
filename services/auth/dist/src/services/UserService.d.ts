/**
 * Enhanced User Service implementation with ABAC, lifecycle management, and business rules
 * Handles CRUD operations with tenant isolation, state machine validation, and comprehensive business rule enforcement
 */
import { User, CreateUserRequest, UpdateUserRequest, UserListResponse, PaginationParams, ValidationResult, UserStatus, ABACContext } from '../models/User';
import { UserService as IUserService } from '../interfaces/UserService';
import { UserRepository } from '../interfaces/UserRepository';
/**
 * Enhanced implementation of UserService interface with ABAC, lifecycle, and business rules
 * Provides comprehensive business logic layer for secure user management operations
 */
export declare class UserService implements IUserService {
    private readonly userRepository;
    private readonly abacEnforcer;
    private readonly lifecycleManager;
    private readonly businessRules;
    constructor(userRepository: UserRepository);
    /**
     * Create a new user with auto-generated ID and client_id within ABAC context
     * @param userData User creation data
     * @param creatorContext ABAC context of the user creating the new user
     * @returns Promise resolving to created user
     * @throws ValidationError for invalid data
     * @throws ConflictError for duplicate username
     * @throws BusinessRuleViolationError for business rule violations
     */
    createUser(userData: CreateUserRequest, creatorContext: ABACContext): Promise<User>;
    /**
     * Retrieve a user by their ID within ABAC context (tenant-scoped)
     * @param id User ID (UUID format)
     * @param requestorContext ABAC context of the requesting user
     * @returns Promise resolving to user or null if not found or different tenant
     */
    getUserById(id: string, requestorContext: ABACContext): Promise<User | null>;
    /**
     * Retrieve all users with pagination within ABAC context (tenant-scoped)
     * @param pagination Pagination parameters
     * @param requestorContext ABAC context of the requesting user
     * @param statusFilter Optional status filter
     * @returns Promise resolving to paginated user list within same tenant
     */
    getAllUsers(pagination: PaginationParams, requestorContext: ABACContext, statusFilter?: UserStatus): Promise<UserListResponse>;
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
    updateUser(id: string, userData: UpdateUserRequest, requestorContext: ABACContext): Promise<User>;
    /**
     * Delete a user by their ID within ABAC context (sets status to DELETED)
     * @param id User ID to delete
     * @param requestorContext ABAC context of the requesting user
     * @returns Promise resolving when deletion is complete
     * @throws NotFoundError if user doesn't exist or is in different tenant
     * @throws SelfDeletionForbiddenError if ADMIN tries to delete themselves
     * @throws BusinessRuleViolationError for other business rule violations
     */
    deleteUser(id: string, requestorContext: ABACContext): Promise<void>;
    /**
     * Validate user data against business rules
     * @param userData User data to validate
     * @returns Validation result with errors if any
     */
    validateUserData(userData: any): ValidationResult;
    /**
     * Validate business rules for user operations
     * @param operation Operation being performed
     * @param requestor User performing the operation
     * @param target Optional target user for the operation
     * @returns Validation result with errors if any
     */
    validateBusinessRules(operation: string, requestor: User, target?: User): ValidationResult;
    /**
     * Validate user lifecycle state transitions
     * @param currentStatus Current user status
     * @param newStatus Desired new status
     * @returns Validation result with errors if any
     */
    validateLifecycleTransition(currentStatus: UserStatus, newStatus: UserStatus): ValidationResult;
    /**
     * Generate client_id based on creator's tenant (ABAC inheritance)
     * @param creatorClientId Creator's client_id (tenant)
     * @returns Generated client_id string (inherits creator's tenant)
     */
    generateClientId(creatorClientId: string): string;
}
//# sourceMappingURL=UserService.d.ts.map
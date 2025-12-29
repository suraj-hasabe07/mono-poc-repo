/**
 * Business Rules Engine
 * Enforces comprehensive business rules for user management operations
 */
import { User, CreateUserRequest, UpdateUserRequest, BusinessRuleResult } from '../models/User';
/**
 * Business Rules Engine class for rule validation and enforcement
 */
export declare class BusinessRulesEngine {
    /**
     * Validate user creation business rules
     *
     * @param creator User creating the new user
     * @param newUserData Data for the new user
     * @returns BusinessRuleResult with validation outcome
     */
    validateUserCreation(creator: User, newUserData: CreateUserRequest): BusinessRuleResult;
    /**
     * Validate user update business rules
     *
     * @param requestor User requesting the update
     * @param targetUser User being updated
     * @param updateData Update data
     * @returns BusinessRuleResult with validation outcome
     */
    validateUserUpdate(requestor: User, targetUser: User, updateData: UpdateUserRequest): BusinessRuleResult;
    /**
     * Validate user deletion business rules
     *
     * @param requestor User requesting the deletion
     * @param targetUser User being deleted
     * @returns BusinessRuleResult with validation outcome
     */
    validateUserDeletion(requestor: User, targetUser: User): BusinessRuleResult;
    /**
     * Validate immutable field modification attempts
     *
     * @param updateData Update data to validate
     * @returns BusinessRuleResult with validation outcome
     */
    validateImmutableFields(updateData: any): BusinessRuleResult;
    /**
     * Enforce business rule with exception throwing
     *
     * @param result Business rule validation result
     * @throws Appropriate business rule exception if validation failed
     */
    enforceRule(result: BusinessRuleResult): void;
    /**
     * Validate all business rules for user creation
     *
     * @param creator User creating the new user
     * @param newUserData Data for the new user
     * @throws Appropriate exception if any rule is violated
     */
    enforceCreationRules(creator: User, newUserData: CreateUserRequest): void;
    /**
     * Validate all business rules for user update
     *
     * @param requestor User requesting the update
     * @param targetUser User being updated
     * @param updateData Update data
     * @throws Appropriate exception if any rule is violated
     */
    enforceUpdateRules(requestor: User, targetUser: User, updateData: UpdateUserRequest): void;
    /**
     * Validate all business rules for user deletion
     *
     * @param requestor User requesting the deletion
     * @param targetUser User being deleted
     * @throws Appropriate exception if any rule is violated
     */
    enforceDeletionRules(requestor: User, targetUser: User): void;
    /**
     * Check if a user can perform a specific operation on another user
     *
     * @param requestor User requesting the operation
     * @param targetUser User being operated on
     * @param operation Operation being performed
     * @returns true if operation is allowed
     */
    canPerformOperation(requestor: User, targetUser: User, operation: string): boolean;
}
//# sourceMappingURL=BusinessRulesEngine.d.ts.map
/**
 * User Lifecycle State Machine Manager
 * Manages user status transitions according to the defined state machine:
 * ACTIVE ↔ INACTIVE → DELETED (terminal state)
 */
import { UserStatus, LifecycleTransition } from '../models/User';
/**
 * User Lifecycle Manager class for state machine enforcement
 */
export declare class UserLifecycleManager {
    /**
     * Valid state transitions map
     * Defines which transitions are allowed from each state
     */
    private readonly validTransitions;
    /**
     * Validate if a state transition is allowed
     *
     * @param currentStatus Current user status
     * @param newStatus Desired new status
     * @returns true if transition is valid
     * @throws InvalidStateTransitionError if transition is invalid
     */
    validateTransition(currentStatus: UserStatus, newStatus: UserStatus): boolean;
    /**
     * Get valid transitions for a given status
     *
     * @param status Current status
     * @returns Array of valid target statuses
     */
    getValidTransitions(status: UserStatus): UserStatus[];
    /**
     * Check if a status is terminal (no further transitions allowed)
     *
     * @param status Status to check
     * @returns true if status is terminal
     */
    isTerminalState(status: UserStatus): boolean;
    /**
     * Validate lifecycle transition with detailed result
     *
     * @param currentStatus Current user status
     * @param newStatus Desired new status
     * @returns LifecycleTransition object with validation result
     */
    validateLifecycleTransition(currentStatus: UserStatus, newStatus: UserStatus): LifecycleTransition;
    /**
     * Get the default initial status for new users
     *
     * @returns Default status for new users
     */
    getDefaultStatus(): UserStatus;
    /**
     * Check if a user can be modified based on their status
     *
     * @param status User status
     * @returns true if user can be modified
     */
    canModifyUser(status: UserStatus): boolean;
    /**
     * Validate status for user creation
     * Users cannot be created directly in DELETED status
     *
     * @param status Desired initial status
     * @returns true if status is valid for creation
     * @throws InvalidStateTransitionError if status is invalid for creation
     */
    validateCreationStatus(status?: UserStatus): boolean;
}
//# sourceMappingURL=UserLifecycleManager.d.ts.map
"use strict";
/**
 * User Lifecycle State Machine Manager
 * Manages user status transitions according to the defined state machine:
 * ACTIVE ↔ INACTIVE → DELETED (terminal state)
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserLifecycleManager = void 0;
const User_1 = require("../models/User");
const errors_1 = require("../types/errors");
/**
 * User Lifecycle Manager class for state machine enforcement
 */
class UserLifecycleManager {
    /**
     * Valid state transitions map
     * Defines which transitions are allowed from each state
     */
    validTransitions = new Map([
        [User_1.UserStatus.ACTIVE, [User_1.UserStatus.INACTIVE, User_1.UserStatus.DELETED]],
        [User_1.UserStatus.INACTIVE, [User_1.UserStatus.ACTIVE, User_1.UserStatus.DELETED]],
        [User_1.UserStatus.DELETED, []] // Terminal state - no transitions allowed
    ]);
    /**
     * Validate if a state transition is allowed
     *
     * @param currentStatus Current user status
     * @param newStatus Desired new status
     * @returns true if transition is valid
     * @throws InvalidStateTransitionError if transition is invalid
     */
    validateTransition(currentStatus, newStatus) {
        // If status is not changing, it's always valid
        if (currentStatus === newStatus) {
            return true;
        }
        const allowedTransitions = this.validTransitions.get(currentStatus) || [];
        if (!allowedTransitions.includes(newStatus)) {
            const validTransitionsText = allowedTransitions.length > 0
                ? allowedTransitions.join(', ')
                : 'none (terminal state)';
            throw new errors_1.InvalidStateTransitionError(`Invalid state transition from ${currentStatus} to ${newStatus}`, `Valid transitions from ${currentStatus}: ${validTransitionsText}`);
        }
        return true;
    }
    /**
     * Get valid transitions for a given status
     *
     * @param status Current status
     * @returns Array of valid target statuses
     */
    getValidTransitions(status) {
        return this.validTransitions.get(status) || [];
    }
    /**
     * Check if a status is terminal (no further transitions allowed)
     *
     * @param status Status to check
     * @returns true if status is terminal
     */
    isTerminalState(status) {
        const transitions = this.validTransitions.get(status) || [];
        return transitions.length === 0;
    }
    /**
     * Validate lifecycle transition with detailed result
     *
     * @param currentStatus Current user status
     * @param newStatus Desired new status
     * @returns LifecycleTransition object with validation result
     */
    validateLifecycleTransition(currentStatus, newStatus) {
        try {
            const isValid = this.validateTransition(currentStatus, newStatus);
            return {
                currentStatus,
                newStatus,
                isValid
            };
        }
        catch (error) {
            if (error instanceof errors_1.InvalidStateTransitionError) {
                return {
                    currentStatus,
                    newStatus,
                    isValid: false,
                    errorMessage: error.message
                };
            }
            throw error;
        }
    }
    /**
     * Get the default initial status for new users
     *
     * @returns Default status for new users
     */
    getDefaultStatus() {
        return User_1.UserStatus.ACTIVE;
    }
    /**
     * Check if a user can be modified based on their status
     *
     * @param status User status
     * @returns true if user can be modified
     */
    canModifyUser(status) {
        // Users in DELETED status cannot be modified
        return status !== User_1.UserStatus.DELETED;
    }
    /**
     * Validate status for user creation
     * Users cannot be created directly in DELETED status
     *
     * @param status Desired initial status
     * @returns true if status is valid for creation
     * @throws InvalidStateTransitionError if status is invalid for creation
     */
    validateCreationStatus(status) {
        if (status === User_1.UserStatus.DELETED) {
            throw new errors_1.InvalidStateTransitionError('Cannot create user with DELETED status', 'Users cannot be created directly in DELETED state. Valid initial statuses: ACTIVE, INACTIVE');
        }
        return true;
    }
}
exports.UserLifecycleManager = UserLifecycleManager;
//# sourceMappingURL=UserLifecycleManager.js.map
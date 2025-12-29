/**
 * Property-based tests for user validation logic
 * Tests Properties 11, 12, 13: Invalid user data, missing fields, and duplicate usernames
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { propertyTestConfig } from '../utils/property-test-config';
import { 
  validCreateUserRequestGenerator,
  invalidCreateUserRequestGenerator,
  validUpdateUserRequestGenerator,
  invalidUpdateUserRequestGenerator,
  validUsernameGenerator,
  invalidUsernameGenerator
} from '../generators/user-generators';
import {
  validateCreateUserRequest,
  validateUpdateUserRequest,
  validateUsername,
  validateRole,
  validateStatus,
  validateUsernameUniqueness,
  generateClientId
} from '../../src/utils/validation';
import { UserRole, UserStatus } from '../../src/models/User';

// Mock username checker for testing uniqueness validation
class MockUsernameChecker {
  private existingUsernames: Set<string> = new Set();
  private userIdToUsername: Map<string, string> = new Map();

  addExistingUsername(username: string, userId?: string): void {
    this.existingUsernames.add(username);
    if (userId) {
      this.userIdToUsername.set(userId, username);
    }
  }

  async checkExists(username: string, excludeId?: string): Promise<boolean> {
    if (excludeId && this.userIdToUsername.get(excludeId) === username) {
      // User is updating their own username to the same value
      return false;
    }
    return this.existingUsernames.has(username);
  }

  clear(): void {
    this.existingUsernames.clear();
    this.userIdToUsername.clear();
  }
}

describe('User Validation Property Tests', () => {
  let usernameChecker: MockUsernameChecker;

  beforeEach(() => {
    usernameChecker = new MockUsernameChecker();
  });

  it('Property 11: Invalid user data is rejected', () => {
    /**
     * Feature: user-crud-api, Property 11: Invalid user data is rejected
     * For any user creation or update with invalid data, the system should return 
     * 400 Bad Request with detailed validation errors
     * Validates: Requirements 6.1
     */
    fc.assert(
      fc.property(
        invalidCreateUserRequestGenerator(),
        (invalidData) => {
          const result = validateCreateUserRequest(invalidData);
          
          // Invalid data should always fail validation
          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors.length).toBeGreaterThan(0);
          
          // Each error should have required fields
          result.errors.forEach(error => {
            expect(error.field).toBeDefined();
            expect(typeof error.field).toBe('string');
            expect(error.message).toBeDefined();
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);
          });
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 11: Invalid update data is rejected', () => {
    /**
     * Feature: user-crud-api, Property 11: Invalid update data is rejected
     * For any user update with invalid data, the system should return 
     * 400 Bad Request with detailed validation errors
     * Validates: Requirements 6.1
     */
    fc.assert(
      fc.property(
        invalidUpdateUserRequestGenerator(),
        (invalidData) => {
          const result = validateUpdateUserRequest(invalidData);
          
          // Invalid data should always fail validation
          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors.length).toBeGreaterThan(0);
          
          // Each error should have required fields
          result.errors.forEach(error => {
            expect(error.field).toBeDefined();
            expect(typeof error.field).toBe('string');
            expect(error.message).toBeDefined();
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);
          });
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 12: Missing required fields are rejected', () => {
    /**
     * Feature: user-crud-api, Property 12: Missing required fields are rejected
     * For any user creation request missing required fields, the system should return 
     * 400 Bad Request specifying which fields are required
     * Validates: Requirements 6.2
     */
    fc.assert(
      fc.property(
        fc.oneof(
          // Missing username
          fc.record({
            role: fc.constantFrom(...Object.values(UserRole)),
            status: fc.option(fc.constantFrom(...Object.values(UserStatus)), { nil: undefined })
          }),
          // Missing role
          fc.record({
            username: validUsernameGenerator(),
            status: fc.option(fc.constantFrom(...Object.values(UserStatus)), { nil: undefined })
          }),
          // Missing both
          fc.record({
            status: fc.option(fc.constantFrom(...Object.values(UserStatus)), { nil: undefined })
          }),
          // Empty object
          fc.constant({}),
          // Null/undefined
          fc.constantFrom(null, undefined)
        ),
        (incompleteData) => {
          const result = validateCreateUserRequest(incompleteData);
          
          // Missing required fields should fail validation
          expect(result.isValid).toBe(false);
          expect(result.errors).toBeDefined();
          expect(result.errors.length).toBeGreaterThan(0);
          
          // Should have specific error messages about missing fields
          const errorMessages = result.errors.map(e => e.message.toLowerCase());
          const hasRequiredFieldError = errorMessages.some(msg => 
            msg.includes('required') || msg.includes('must be provided')
          );
          expect(hasRequiredFieldError).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 13: Duplicate usernames are rejected', async () => {
    /**
     * Feature: user-crud-api, Property 13: Duplicate usernames are rejected
     * For any user creation or update with a duplicate username, the system should return 
     * 409 Conflict
     * Validates: Requirements 6.3
     */
    await fc.assert(
      fc.asyncProperty(
        fc.array(validUsernameGenerator(), { minLength: 2, maxLength: 5 }),
        async (usernames) => {
          // Clear state for each test iteration
          usernameChecker.clear();
          
          // Add first username as existing
          const existingUsername = usernames[0];
          usernameChecker.addExistingUsername(existingUsername, 'existing-user-id');
          
          // Test each subsequent username for uniqueness
          for (let i = 1; i < usernames.length; i++) {
            const testUsername = usernames[i];
            const result = await validateUsernameUniqueness(
              testUsername,
              (username, excludeId) => usernameChecker.checkExists(username, excludeId)
            );
            
            if (testUsername === existingUsername) {
              // Duplicate username should fail validation
              expect(result.isValid).toBe(false);
              expect(result.errors).toBeDefined();
              expect(result.errors.length).toBeGreaterThan(0);
              
              const hasConflictError = result.errors.some(error => 
                error.message.toLowerCase().includes('already exists') ||
                error.message.toLowerCase().includes('duplicate')
              );
              expect(hasConflictError).toBe(true);
            } else {
              // Unique username should pass validation
              expect(result.isValid).toBe(true);
              expect(result.errors.length).toBe(0);
            }
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 13: Username uniqueness allows self-update', async () => {
    /**
     * Feature: user-crud-api, Property 13: Username uniqueness allows self-update
     * When a user updates their own username to the same value, it should be allowed
     * Validates: Requirements 6.3
     */
    await fc.assert(
      fc.asyncProperty(
        validUsernameGenerator(),
        fc.uuid(),
        async (username, userId) => {
          // Clear state for each test iteration
          usernameChecker.clear();
          
          // Add username as existing for this user
          usernameChecker.addExistingUsername(username, userId);
          
          // Test updating to the same username (should be allowed)
          const result = await validateUsernameUniqueness(
            username,
            (username, excludeId) => usernameChecker.checkExists(username, excludeId),
            userId
          );
          
          // Self-update should be allowed
          expect(result.isValid).toBe(true);
          expect(result.errors.length).toBe(0);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Valid data passes validation', () => {
    /**
     * Feature: user-crud-api, Property: Valid data passes validation
     * For any valid user creation request, validation should pass
     * Validates: Requirements 6.1, 6.2
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        (validData) => {
          const result = validateCreateUserRequest(validData);
          
          // Valid data should pass validation
          expect(result.isValid).toBe(true);
          expect(result.errors.length).toBe(0);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Valid update data passes validation', () => {
    /**
     * Feature: user-crud-api, Property: Valid update data passes validation
     * For any valid user update request, validation should pass
     * Validates: Requirements 6.1, 6.2
     */
    fc.assert(
      fc.property(
        validUpdateUserRequestGenerator(),
        (validData) => {
          const result = validateUpdateUserRequest(validData);
          
          // Valid data should pass validation
          expect(result.isValid).toBe(true);
          expect(result.errors.length).toBe(0);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Username validation is consistent', () => {
    /**
     * Feature: user-crud-api, Property: Username validation is consistent
     * Username validation should consistently reject invalid usernames
     * Validates: Requirements 6.1, 6.2
     */
    fc.assert(
      fc.property(
        invalidUsernameGenerator(),
        (invalidUsername) => {
          const errors = validateUsername(invalidUsername);
          
          // Invalid usernames should always produce errors
          expect(errors.length).toBeGreaterThan(0);
          
          // Each error should be well-formed
          errors.forEach(error => {
            expect(error.field).toBe('username');
            expect(error.message).toBeDefined();
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);
          });
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Role validation is consistent', () => {
    /**
     * Feature: user-crud-api, Property: Role validation is consistent
     * Role validation should consistently reject invalid roles
     * Validates: Requirements 6.1, 6.2
     */
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constantFrom('CEO', 'DEVELOPER', 'USER', 'GUEST', 'INVALID', '', 'admin', 'manager'),
          fc.constant(null),
          fc.constant(undefined),
          fc.integer(),
          fc.boolean(),
          fc.object()
        ),
        (invalidRole) => {
          const errors = validateRole(invalidRole);
          
          // Invalid roles should always produce errors
          expect(errors.length).toBeGreaterThan(0);
          
          // Each error should be well-formed
          errors.forEach(error => {
            expect(error.field).toBe('role');
            expect(error.message).toBeDefined();
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);
          });
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Status validation is consistent', () => {
    /**
     * Feature: user-crud-api, Property: Status validation is consistent
     * Status validation should consistently reject invalid statuses
     * Validates: Requirements 6.1, 6.2
     */
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constantFrom('ENABLED', 'DISABLED', 'PENDING', 'DELETED', '', 'active', 'inactive'),
          fc.integer(),
          fc.boolean(),
          fc.object()
        ),
        (invalidStatus) => {
          const errors = validateStatus(invalidStatus);
          
          // Invalid statuses should always produce errors
          expect(errors.length).toBeGreaterThan(0);
          
          // Each error should be well-formed
          errors.forEach(error => {
            expect(error.field).toBe('status');
            expect(error.message).toBeDefined();
            expect(typeof error.message).toBe('string');
            expect(error.message.length).toBeGreaterThan(0);
          });
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Client ID generation is consistent', () => {
    /**
     * Feature: user-crud-api, Property: Client ID generation is consistent
     * Client ID generation should produce valid, role-based IDs
     * Validates: Requirements 2.2
     */
    fc.assert(
      fc.property(
        fc.constantFrom(...Object.values(UserRole)),
        (role) => {
          const clientId = generateClientId(role);
          
          // Client ID should be generated
          expect(clientId).toBeDefined();
          expect(typeof clientId).toBe('string');
          expect(clientId.length).toBeGreaterThan(0);
          
          // Client ID should start with role-based prefix
          const expectedPrefix = {
            [UserRole.ADMIN]: 'ADM',
            [UserRole.MANAGER]: 'MGR',
            [UserRole.EMPLOYEE]: 'EMP'
          }[role];
          
          expect(clientId).toMatch(new RegExp(`^${expectedPrefix}-`));
          
          // Client ID should have the expected format (PREFIX-TIMESTAMP-RANDOM)
          const parts = clientId.split('-');
          expect(parts.length).toBe(3);
          expect(parts[0]).toBe(expectedPrefix);
          expect(parts[1].length).toBeGreaterThan(0); // Timestamp part
          expect(parts[2].length).toBeGreaterThan(0); // Random part
        }
      ),
      propertyTestConfig
    );
  });

  it('Property: Client ID generation produces unique values', () => {
    /**
     * Feature: user-crud-api, Property: Client ID generation produces unique values
     * Multiple client ID generations should produce unique values
     * Validates: Requirements 2.2
     */
    fc.assert(
      fc.property(
        fc.constantFrom(...Object.values(UserRole)),
        fc.integer({ min: 2, max: 20 }),
        (role, count) => {
          const clientIds = new Set<string>();
          
          // Generate multiple client IDs
          for (let i = 0; i < count; i++) {
            const clientId = generateClientId(role);
            clientIds.add(clientId);
          }
          
          // All client IDs should be unique
          expect(clientIds.size).toBe(count);
        }
      ),
      propertyTestConfig
    );
  });
});
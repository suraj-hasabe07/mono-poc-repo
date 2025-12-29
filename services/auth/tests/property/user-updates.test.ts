/**
 * Property-based tests for user update functionality
 * Tests Property 7: User updates preserve immutable fields
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { propertyTestConfig } from '../utils/property-test-config';
import { 
  validCreateUserRequestGenerator, 
  validUpdateUserRequestGenerator,
  validUuidGenerator
} from '../generators/user-generators';
import { UserService } from '../../src/services/UserService';
import { InMemoryUserRepository } from '../../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../../src/database/InMemoryUserDatabase';
import { CreateUserRequest, UpdateUserRequest, User } from '../../src/models/User';

describe('User Update Property Tests', () => {
  let userService: UserService;
  let userRepository: InMemoryUserRepository;
  let userDatabase: InMemoryUserDatabase;

  beforeEach(() => {
    userDatabase = new InMemoryUserDatabase();
    userRepository = new InMemoryUserRepository(userDatabase);
    userService = new UserService(userRepository);
  });

  it('Property 7: User updates preserve immutable fields', () => {
    /**
     * Feature: user-crud-api, Property 7: User updates preserve immutable fields
     * For any user update operation, the system should update only mutable fields 
     * and preserve id and client_id
     * Validates: Requirements 2.5
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        validUpdateUserRequestGenerator(),
        async (createData: CreateUserRequest, updateData: UpdateUserRequest) => {
          // Create a user first
          const originalUser = await userService.createUser(createData);
          
          // Store original immutable field values
          const originalId = originalUser.id;
          const originalClientId = originalUser.client_id;
          const originalCreatedAt = originalUser.created_at;
          
          // Update the user
          const updatedUser = await userService.updateUser(originalUser.id, updateData);
          
          // Verify immutable fields are preserved
          expect(updatedUser.id).toBe(originalId);
          expect(updatedUser.client_id).toBe(originalClientId);
          expect(updatedUser.created_at).toEqual(originalCreatedAt);
          
          // Verify updated_at is changed
          expect(updatedUser.updated_at.getTime()).toBeGreaterThan(originalUser.updated_at.getTime());
          
          // Verify mutable fields are updated correctly
          if (updateData.username !== undefined) {
            expect(updatedUser.username).toBe(updateData.username);
          } else {
            expect(updatedUser.username).toBe(originalUser.username);
          }
          
          if (updateData.role !== undefined) {
            expect(updatedUser.role).toBe(updateData.role);
          } else {
            expect(updatedUser.role).toBe(originalUser.role);
          }
          
          if (updateData.status !== undefined) {
            expect(updatedUser.status).toBe(updateData.status);
          } else {
            expect(updatedUser.status).toBe(originalUser.status);
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 7 Edge Case: Update with no changes preserves all fields', () => {
    /**
     * Feature: user-crud-api, Property 7 Edge Case: Update with no changes
     * When updating a user with the same values, all fields should be preserved
     * except updated_at which should be refreshed
     * Validates: Requirements 2.5
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        async (createData: CreateUserRequest) => {
          // Create a user first
          const originalUser = await userService.createUser(createData);
          
          // Wait a small amount to ensure updated_at will be different
          await new Promise(resolve => setTimeout(resolve, 1));
          
          // Update with same values
          const updateData: UpdateUserRequest = {
            username: originalUser.username,
            role: originalUser.role,
            status: originalUser.status
          };
          
          const updatedUser = await userService.updateUser(originalUser.id, updateData);
          
          // Verify immutable fields are preserved
          expect(updatedUser.id).toBe(originalUser.id);
          expect(updatedUser.client_id).toBe(originalUser.client_id);
          expect(updatedUser.created_at).toEqual(originalUser.created_at);
          
          // Verify mutable fields remain the same
          expect(updatedUser.username).toBe(originalUser.username);
          expect(updatedUser.role).toBe(originalUser.role);
          expect(updatedUser.status).toBe(originalUser.status);
          
          // Verify updated_at is refreshed
          expect(updatedUser.updated_at.getTime()).toBeGreaterThan(originalUser.updated_at.getTime());
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 7 Partial Updates: Only specified fields are updated', () => {
    /**
     * Feature: user-crud-api, Property 7 Partial Updates
     * When updating only some fields, unspecified fields should remain unchanged
     * Validates: Requirements 2.5
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        fc.oneof(
          // Update only username
          fc.record({ username: validUpdateUserRequestGenerator().map(u => u.username).filter(u => u !== undefined) }),
          // Update only role  
          fc.record({ role: validUpdateUserRequestGenerator().map(u => u.role).filter(r => r !== undefined) }),
          // Update only status
          fc.record({ status: validUpdateUserRequestGenerator().map(u => u.status).filter(s => s !== undefined) })
        ),
        async (createData: CreateUserRequest, updateData: UpdateUserRequest) => {
          // Create a user first
          const originalUser = await userService.createUser(createData);
          
          // Update the user with partial data
          const updatedUser = await userService.updateUser(originalUser.id, updateData);
          
          // Verify immutable fields are preserved
          expect(updatedUser.id).toBe(originalUser.id);
          expect(updatedUser.client_id).toBe(originalUser.client_id);
          expect(updatedUser.created_at).toEqual(originalUser.created_at);
          
          // Verify updated_at is changed
          expect(updatedUser.updated_at.getTime()).toBeGreaterThan(originalUser.updated_at.getTime());
          
          // Verify only the specified field is updated, others remain the same
          if ('username' in updateData) {
            expect(updatedUser.username).toBe(updateData.username);
            expect(updatedUser.role).toBe(originalUser.role);
            expect(updatedUser.status).toBe(originalUser.status);
          } else if ('role' in updateData) {
            expect(updatedUser.username).toBe(originalUser.username);
            expect(updatedUser.role).toBe(updateData.role);
            expect(updatedUser.status).toBe(originalUser.status);
          } else if ('status' in updateData) {
            expect(updatedUser.username).toBe(originalUser.username);
            expect(updatedUser.role).toBe(originalUser.role);
            expect(updatedUser.status).toBe(updateData.status);
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 7 Immutable Field Rejection: Attempts to modify immutable fields are rejected', () => {
    /**
     * Feature: user-crud-api, Property 7 Immutable Field Rejection
     * When attempting to update immutable fields (id, client_id), the system should reject the request
     * Validates: Requirements 2.5
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        validUuidGenerator(),
        fc.string({ minLength: 5, maxLength: 20 }),
        async (createData: CreateUserRequest, newId: string, newClientId: string) => {
          // Create a user first
          const originalUser = await userService.createUser(createData);
          
          // Attempt to update with immutable fields
          const invalidUpdateData = {
            id: newId,
            client_id: newClientId,
            username: 'new_username'
          } as any;
          
          // This should throw a validation error
          await expect(
            userService.updateUser(originalUser.id, invalidUpdateData)
          ).rejects.toThrow(/Cannot modify immutable fields/);
        }
      ),
      propertyTestConfig
    );
  });
});
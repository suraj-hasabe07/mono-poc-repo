/**
 * Property-based tests for repository operations
 * Tests Properties 5, 6, and 8 for repository CRUD operations
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { propertyTestConfig } from '../utils/property-test-config';
import { 
  validCreateUserRequestGenerator, 
  validUuidGenerator, 
  invalidUuidGenerator,
  validPaginationGenerator 
} from '../generators/user-generators';
import { InMemoryUserRepository } from '../../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../../src/database/InMemoryUserDatabase';
import { User, UserRole, UserStatus, CreateUserRequest } from '../../src/models/User';

describe('Repository Operations Property Tests', () => {
  let repository: InMemoryUserRepository;
  let database: InMemoryUserDatabase;

  beforeEach(() => {
    database = new InMemoryUserDatabase();
    repository = new InMemoryUserRepository(database);
  });

  /**
   * Helper function to create a valid user for testing
   */
  const createTestUser = (userData: CreateUserRequest): User => {
    return {
      id: crypto.randomUUID(),
      username: userData.username,
      role: userData.role,
      client_id: generateClientId(userData.role),
      status: userData.status || UserStatus.ACTIVE,
      created_at: new Date(),
      updated_at: new Date()
    };
  };

  /**
   * Helper function to generate client_id based on role
   */
  const generateClientId = (role: UserRole): string => {
    const prefix = {
      [UserRole.ADMIN]: 'ADM',
      [UserRole.MANAGER]: 'MGR',
      [UserRole.EMPLOYEE]: 'EMP'
    }[role];
    
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    
    return `${prefix}-${timestamp}-${random}`.toUpperCase();
  };

  it('Property 5: Non-existent user operations return 404', () => {
    /**
     * Feature: user-crud-api, Property 5: Non-existent user operations return 404
     * For any operation on a non-existent user ID, the system should return 404 Not Found
     * Validates: Requirements 2.4, 6.4
     */
    fc.assert(
      fc.property(
        validUuidGenerator(),
        async (nonExistentId: string) => {
          // Ensure the ID doesn't exist by clearing the repository
          await repository.clear();
          
          // Test findById with non-existent ID
          const foundUser = await repository.findById(nonExistentId);
          expect(foundUser).toBeNull();
          
          // Test update with non-existent ID - should throw error
          await expect(
            repository.update(nonExistentId, { username: 'newname' })
          ).rejects.toThrow();
          
          // Test delete with non-existent ID - should return false
          const deleteResult = await repository.delete(nonExistentId);
          expect(deleteResult).toBe(false);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 5 Edge Case: Invalid UUID format operations', () => {
    /**
     * Feature: user-crud-api, Property 5 Edge Case: Invalid UUID format operations
     * For any operation with invalid UUID format, the system should handle gracefully
     * Validates: Requirements 2.4, 6.4
     */
    fc.assert(
      fc.property(
        invalidUuidGenerator(),
        async (invalidId: string) => {
          // Test findById with invalid ID format
          const foundUser = await repository.findById(invalidId);
          expect(foundUser).toBeNull();
          
          // Test delete with invalid ID format - should return false
          const deleteResult = await repository.delete(invalidId);
          expect(deleteResult).toBe(false);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 6: User listing includes pagination', () => {
    /**
     * Feature: user-crud-api, Property 6: User listing includes pagination
     * For any GET /users request, the system should return all users with proper pagination metadata
     * Validates: Requirements 2.3, 7.4
     */
    fc.assert(
      fc.property(
        fc.array(validCreateUserRequestGenerator(), { minLength: 0, maxLength: 20 })
          .map(requests => 
            // Ensure unique usernames to avoid conflicts
            requests.map((req, index) => ({
              ...req,
              username: `${req.username}_${index}_${Date.now()}`
            }))
          ),
        validPaginationGenerator(),
        async (userDataArray: CreateUserRequest[], pagination) => {
          // Clear repository and add test users
          await repository.clear();
          
          // Create and save all test users
          const testUsers: User[] = [];
          for (const userData of userDataArray) {
            const user = createTestUser(userData);
            await repository.save(user);
            testUsers.push(user);
          }
          
          // Calculate expected pagination values
          const totalUsers = testUsers.length;
          const offset = (pagination.page - 1) * pagination.limit;
          const expectedUsersInPage = Math.min(
            pagination.limit, 
            Math.max(0, totalUsers - offset)
          );
          
          // Test findAll with pagination
          const result = await repository.findAll(offset, pagination.limit);
          
          // Verify pagination behavior
          expect(result).toBeInstanceOf(Array);
          expect(result.length).toBe(expectedUsersInPage);
          
          // Verify total count
          const totalCount = await repository.count();
          expect(totalCount).toBe(totalUsers);
          
          // Verify returned users are valid User objects
          result.forEach(user => {
            expect(user).toHaveProperty('id');
            expect(user).toHaveProperty('username');
            expect(user).toHaveProperty('role');
            expect(user).toHaveProperty('client_id');
            expect(user).toHaveProperty('status');
            expect(user).toHaveProperty('created_at');
            expect(user).toHaveProperty('updated_at');
          });
          
          // Verify users are sorted consistently (by created_at)
          if (result.length > 1) {
            for (let i = 1; i < result.length; i++) {
              expect(result[i].created_at.getTime()).toBeGreaterThanOrEqual(
                result[i - 1].created_at.getTime()
              );
            }
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 6 Edge Case: Empty repository pagination', () => {
    /**
     * Feature: user-crud-api, Property 6 Edge Case: Empty repository pagination
     * For any pagination request on empty repository, should return empty array
     * Validates: Requirements 2.3, 7.4
     */
    fc.assert(
      fc.property(
        validPaginationGenerator(),
        async (pagination) => {
          // Ensure repository is empty
          await repository.clear();
          
          const offset = (pagination.page - 1) * pagination.limit;
          const result = await repository.findAll(offset, pagination.limit);
          
          // Should return empty array
          expect(result).toEqual([]);
          expect(result.length).toBe(0);
          
          // Total count should be 0
          const totalCount = await repository.count();
          expect(totalCount).toBe(0);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 8: User deletion removes records', () => {
    /**
     * Feature: user-crud-api, Property 8: User deletion removes records
     * For any existing user, deletion should remove the user from the system completely
     * Validates: Requirements 2.6
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        async (userData: CreateUserRequest) => {
          // Clear repository
          await repository.clear();
          
          // Create and save a test user
          const testUser = createTestUser(userData);
          await repository.save(testUser);
          
          // Verify user exists before deletion
          const userBeforeDeletion = await repository.findById(testUser.id);
          expect(userBeforeDeletion).not.toBeNull();
          expect(userBeforeDeletion?.id).toBe(testUser.id);
          
          // Verify user can be found by username
          const userByUsername = await repository.findByUsername(testUser.username);
          expect(userByUsername).not.toBeNull();
          expect(userByUsername?.id).toBe(testUser.id);
          
          // Get count before deletion
          const countBeforeDeletion = await repository.count();
          expect(countBeforeDeletion).toBeGreaterThan(0);
          
          // Delete the user
          const deleteResult = await repository.delete(testUser.id);
          expect(deleteResult).toBe(true);
          
          // Verify user no longer exists after deletion
          const userAfterDeletion = await repository.findById(testUser.id);
          expect(userAfterDeletion).toBeNull();
          
          // Verify user cannot be found by username after deletion
          const userByUsernameAfterDeletion = await repository.findByUsername(testUser.username);
          expect(userByUsernameAfterDeletion).toBeNull();
          
          // Verify count decreased
          const countAfterDeletion = await repository.count();
          expect(countAfterDeletion).toBe(countBeforeDeletion - 1);
          
          // Verify username is available again (not in index)
          const usernameExists = await repository.usernameExists(testUser.username);
          expect(usernameExists).toBe(false);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 8 Edge Case: Multiple user deletion consistency', () => {
    /**
     * Feature: user-crud-api, Property 8 Edge Case: Multiple user deletion consistency
     * For multiple users, deletion should maintain data consistency
     * Validates: Requirements 2.6
     */
    fc.assert(
      fc.property(
        fc.array(validCreateUserRequestGenerator(), { minLength: 2, maxLength: 10 })
          .map(requests => 
            // Ensure unique usernames to avoid conflicts
            requests.map((req, index) => ({
              ...req,
              username: `${req.username}_${index}_${Date.now()}`
            }))
          ),
        async (userDataArray: CreateUserRequest[]) => {
          // Clear repository and add test users
          await repository.clear();
          
          // Create and save all test users
          const testUsers: User[] = [];
          for (const userData of userDataArray) {
            const user = createTestUser(userData);
            await repository.save(user);
            testUsers.push(user);
          }
          
          const initialCount = await repository.count();
          expect(initialCount).toBe(testUsers.length);
          
          // Delete half of the users
          const usersToDelete = testUsers.slice(0, Math.floor(testUsers.length / 2));
          const usersToKeep = testUsers.slice(Math.floor(testUsers.length / 2));
          
          // Delete selected users
          for (const user of usersToDelete) {
            const deleteResult = await repository.delete(user.id);
            expect(deleteResult).toBe(true);
          }
          
          // Verify deleted users are gone
          for (const user of usersToDelete) {
            const foundUser = await repository.findById(user.id);
            expect(foundUser).toBeNull();
            
            const usernameExists = await repository.usernameExists(user.username);
            expect(usernameExists).toBe(false);
          }
          
          // Verify remaining users still exist
          for (const user of usersToKeep) {
            const foundUser = await repository.findById(user.id);
            expect(foundUser).not.toBeNull();
            expect(foundUser?.id).toBe(user.id);
            
            const usernameExists = await repository.usernameExists(user.username);
            expect(usernameExists).toBe(true);
          }
          
          // Verify final count
          const finalCount = await repository.count();
          expect(finalCount).toBe(usersToKeep.length);
          
          // Verify database integrity
          const integrityIssues = repository.validateIntegrity();
          expect(integrityIssues).toEqual([]);
        }
      ),
      propertyTestConfig
    );
  });
});
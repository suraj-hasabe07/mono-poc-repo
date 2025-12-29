/**
 * Unit Tests for Repository Layer Data Consistency
 * Requirements: 4.4, 4.5, 4.6 - Test repository layer data consistency
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { InMemoryUserRepository } from '../../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../../src/database/InMemoryUserDatabase';
import { User, UserRole, UserStatus } from '../../src/models/User';
import { v4 as uuidv4 } from 'uuid';

describe('Repository Data Consistency', () => {
  let repository: InMemoryUserRepository;
  let database: InMemoryUserDatabase;

  beforeEach(() => {
    database = new InMemoryUserDatabase();
    repository = new InMemoryUserRepository(database);
  });

  describe('Data integrity constraints', () => {
    it('should maintain unique user IDs across operations', async () => {
      // Arrange
      const user1 = createTestUser('user1', UserRole.ADMIN);
      const user2 = createTestUser('user2', UserRole.MANAGER);

      // Act
      const saved1 = await repository.save(user1);
      const saved2 = await repository.save(user2);

      // Assert
      expect(saved1.id).not.toBe(saved2.id);
      expect(saved1.id).toBe(user1.id);
      expect(saved2.id).toBe(user2.id);
    });

    it('should enforce username uniqueness constraint', async () => {
      // Arrange
      const user1 = createTestUser('duplicate_user', UserRole.ADMIN);
      const user2 = createTestUser('duplicate_user', UserRole.MANAGER);

      // Act
      await repository.save(user1);

      // Assert
      await expect(repository.save(user2)).rejects.toThrow('Username already exists');
    });

    it('should maintain referential integrity after updates', async () => {
      // Arrange
      const user = createTestUser('test_user', UserRole.ADMIN);
      const savedUser = await repository.save(user);

      // Act
      const updatedUser = await repository.update(savedUser.id, { username: 'updated_user' });

      // Assert
      expect(updatedUser.id).toBe(savedUser.id);
      expect(updatedUser.client_id).toBe(savedUser.client_id);
      expect(updatedUser.username).toBe('updated_user');
      expect(updatedUser.created_at).toEqual(savedUser.created_at);
      expect(updatedUser.updated_at.getTime()).toBeGreaterThan(savedUser.updated_at.getTime());
    });

    it('should maintain data consistency during concurrent operations', async () => {
      // Arrange
      const users = Array.from({ length: 10 }, (_, i) => 
        createTestUser(`concurrent_user_${i}`, UserRole.ADMIN)
      );

      // Act - Concurrent saves
      const savePromises = users.map(user => repository.save(user));
      const savedUsers = await Promise.all(savePromises);

      // Assert
      expect(savedUsers).toHaveLength(10);
      const userIds = savedUsers.map(u => u.id);
      const uniqueIds = new Set(userIds);
      expect(uniqueIds.size).toBe(10); // All IDs should be unique

      const usernames = savedUsers.map(u => u.username);
      const uniqueUsernames = new Set(usernames);
      expect(uniqueUsernames.size).toBe(10); // All usernames should be unique
    });
  });

  describe('CRUD operation consistency', () => {
    it('should maintain consistent state after create operations', async () => {
      // Arrange
      const user = createTestUser('create_test', UserRole.ADMIN);

      // Act
      const savedUser = await repository.save(user);
      const retrievedUser = await repository.findById(savedUser.id);
      const allUsers = await repository.findAll(0, 10);
      const count = await repository.count();

      // Assert
      expect(retrievedUser).toEqual(savedUser);
      expect(allUsers).toContainEqual(savedUser);
      expect(count).toBe(1);
    });

    it('should maintain consistent state after update operations', async () => {
      // Arrange
      const user = createTestUser('update_test', UserRole.ADMIN);
      const savedUser = await repository.save(user);

      // Act
      const updateData = { username: 'updated_test', status: UserStatus.INACTIVE };
      const updatedUser = await repository.update(savedUser.id, updateData);
      const retrievedUser = await repository.findById(savedUser.id);
      const foundByUsername = await repository.findByUsername('updated_test');

      // Assert
      expect(updatedUser.username).toBe('updated_test');
      expect(updatedUser.status).toBe(UserStatus.INACTIVE);
      expect(retrievedUser).toEqual(updatedUser);
      expect(foundByUsername).toEqual(updatedUser);
    });

    it('should maintain consistent state after delete operations', async () => {
      // Arrange
      const user = createTestUser('delete_test', UserRole.ADMIN);
      const savedUser = await repository.save(user);

      // Act
      const deleteResult = await repository.delete(savedUser.id);
      const retrievedUser = await repository.findById(savedUser.id);
      const foundByUsername = await repository.findByUsername(savedUser.username);
      const allUsers = await repository.findAll(0, 10);
      const count = await repository.count();

      // Assert
      expect(deleteResult).toBe(true);
      expect(retrievedUser).toBeNull();
      expect(foundByUsername).toBeNull();
      expect(allUsers).not.toContainEqual(savedUser);
      expect(count).toBe(0);
    });
  });

  describe('Index consistency', () => {
    it('should maintain username index consistency', async () => {
      // Arrange
      const user = createTestUser('index_test', UserRole.ADMIN);
      const savedUser = await repository.save(user);

      // Act & Assert - Initial state
      let foundUser = await repository.findByUsername('index_test');
      expect(foundUser).toEqual(savedUser);

      // Act & Assert - After update
      const updatedUser = await repository.update(savedUser.id, { username: 'updated_index_test' });
      foundUser = await repository.findByUsername('updated_index_test');
      expect(foundUser).toEqual(updatedUser);

      // Old username should not be found
      const oldUsernameResult = await repository.findByUsername('index_test');
      expect(oldUsernameResult).toBeNull();

      // Act & Assert - After delete
      await repository.delete(updatedUser.id);
      foundUser = await repository.findByUsername('updated_index_test');
      expect(foundUser).toBeNull();
    });

    it('should handle username index updates correctly', async () => {
      // Arrange
      const user1 = createTestUser('user1', UserRole.ADMIN);
      const user2 = createTestUser('user2', UserRole.MANAGER);
      await repository.save(user1);
      await repository.save(user2);

      // Act - Update user1's username to user2's old username after user2 is updated
      await repository.update(user2.id, { username: 'user2_updated' });
      const updatedUser1 = await repository.update(user1.id, { username: 'user2' });

      // Assert
      const foundUser = await repository.findByUsername('user2');
      expect(foundUser).toEqual(updatedUser1);
    });
  });

  describe('Pagination consistency', () => {
    it('should maintain consistent pagination across operations', async () => {
      // Arrange
      const users = Array.from({ length: 25 }, (_, i) => 
        createTestUser(`page_user_${i.toString().padStart(2, '0')}`, UserRole.ADMIN)
      );

      for (const user of users) {
        await repository.save(user);
      }

      // Act & Assert - Test pagination consistency
      const page1 = await repository.findAll(0, 10);
      const page2 = await repository.findAll(10, 10);
      const page3 = await repository.findAll(20, 10);
      const totalCount = await repository.count();

      expect(page1).toHaveLength(10);
      expect(page2).toHaveLength(10);
      expect(page3).toHaveLength(5);
      expect(totalCount).toBe(25);

      // Ensure no duplicates across pages
      const allPagedUsers = [...page1, ...page2, ...page3];
      const uniqueIds = new Set(allPagedUsers.map(u => u.id));
      expect(uniqueIds.size).toBe(25);
    });

    it('should handle pagination edge cases consistently', async () => {
      // Arrange
      const user = createTestUser('single_user', UserRole.ADMIN);
      await repository.save(user);

      // Act & Assert - Test edge cases
      const emptyPage = await repository.findAll(10, 10); // Beyond available data
      const oversizedPage = await repository.findAll(0, 100); // Larger than dataset
      const zeroLimitPage = await repository.findAll(0, 0); // Zero limit

      expect(emptyPage).toHaveLength(0);
      expect(oversizedPage).toHaveLength(1);
      expect(zeroLimitPage).toHaveLength(0);
    });
  });

  describe('Transaction-like consistency', () => {
    it('should handle failed operations without corrupting data', async () => {
      // Arrange
      const user1 = createTestUser('consistent_user1', UserRole.ADMIN);
      const user2 = createTestUser('consistent_user2', UserRole.MANAGER);
      await repository.save(user1);

      // Act - Attempt to save user with duplicate username (should fail)
      const duplicateUser = createTestUser('consistent_user1', UserRole.EMPLOYEE);
      
      try {
        await repository.save(duplicateUser);
      } catch (error) {
        // Expected to fail
      }

      // Save a valid user after the failed operation
      await repository.save(user2);

      // Assert - Data should remain consistent
      const allUsers = await repository.findAll(0, 10);
      const count = await repository.count();
      
      expect(allUsers).toHaveLength(2);
      expect(count).toBe(2);
      expect(allUsers.map(u => u.username)).toEqual(['consistent_user1', 'consistent_user2']);
    });

    it('should maintain consistency during bulk operations', async () => {
      // Arrange
      const users = Array.from({ length: 5 }, (_, i) => 
        createTestUser(`bulk_user_${i}`, UserRole.ADMIN)
      );

      // Act - Bulk save
      const savedUsers: User[] = [];
      for (const user of users) {
        savedUsers.push(await repository.save(user));
      }

      // Act - Bulk update
      const updatePromises = savedUsers.map(user => 
        repository.update(user.id, { status: UserStatus.INACTIVE })
      );
      const updatedUsers = await Promise.all(updatePromises);

      // Assert
      expect(updatedUsers).toHaveLength(5);
      updatedUsers.forEach(user => {
        expect(user.status).toBe(UserStatus.INACTIVE);
      });

      const allUsers = await repository.findAll(0, 10);
      expect(allUsers).toHaveLength(5);
      allUsers.forEach(user => {
        expect(user.status).toBe(UserStatus.INACTIVE);
      });
    });
  });

  describe('Data validation consistency', () => {
    it('should consistently validate data across all operations', async () => {
      // Arrange
      const validUser = createTestUser('valid_user', UserRole.ADMIN);
      const savedUser = await repository.save(validUser);

      // Act & Assert - Test invalid updates
      await expect(repository.update(savedUser.id, { username: '' })).rejects.toThrow();
      await expect(repository.update(savedUser.id, { role: 'INVALID_ROLE' as UserRole })).rejects.toThrow();
      await expect(repository.update(savedUser.id, { status: 'INVALID_STATUS' as UserStatus })).rejects.toThrow();

      // Verify user remains unchanged after failed updates
      const unchangedUser = await repository.findById(savedUser.id);
      expect(unchangedUser).toEqual(savedUser);
    });

    it('should maintain timestamp consistency', async () => {
      // Arrange
      const user = createTestUser('timestamp_user', UserRole.ADMIN);
      const beforeSave = new Date();

      // Act
      const savedUser = await repository.save(user);
      const afterSave = new Date();

      // Assert - Creation timestamps
      expect(savedUser.created_at.getTime()).toBeGreaterThanOrEqual(beforeSave.getTime());
      expect(savedUser.created_at.getTime()).toBeLessThanOrEqual(afterSave.getTime());
      expect(savedUser.updated_at).toEqual(savedUser.created_at);

      // Act - Update
      const beforeUpdate = new Date();
      const updatedUser = await repository.update(savedUser.id, { username: 'updated_timestamp_user' });
      const afterUpdate = new Date();

      // Assert - Update timestamps
      expect(updatedUser.created_at).toEqual(savedUser.created_at); // Should not change
      expect(updatedUser.updated_at.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
      expect(updatedUser.updated_at.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
      expect(updatedUser.updated_at.getTime()).toBeGreaterThan(savedUser.updated_at.getTime());
    });
  });

  describe('Memory management consistency', () => {
    it('should properly clean up deleted user data', async () => {
      // Arrange
      const user = createTestUser('cleanup_user', UserRole.ADMIN);
      const savedUser = await repository.save(user);

      // Act
      await repository.delete(savedUser.id);

      // Assert - All references should be cleaned up
      const byId = await repository.findById(savedUser.id);
      const byUsername = await repository.findByUsername(savedUser.username);
      const inList = await repository.findAll(0, 10);
      const count = await repository.count();

      expect(byId).toBeNull();
      expect(byUsername).toBeNull();
      expect(inList).not.toContainEqual(savedUser);
      expect(count).toBe(0);
    });

    it('should handle large datasets consistently', async () => {
      // Arrange & Act - Create large dataset
      const largeDatasetSize = 1000;
      const users: User[] = [];

      for (let i = 0; i < largeDatasetSize; i++) {
        const user = createTestUser(`large_user_${i}`, UserRole.ADMIN);
        users.push(await repository.save(user));
      }

      // Assert - Verify consistency
      const count = await repository.count();
      expect(count).toBe(largeDatasetSize);

      // Test random access
      const randomIndex = Math.floor(Math.random() * largeDatasetSize);
      const randomUser = users[randomIndex];
      if (randomUser) {
        const foundUser = await repository.findById(randomUser.id);
        expect(foundUser).toEqual(randomUser);
      }

      // Test pagination with large dataset
      const firstPage = await repository.findAll(0, 50);
      const lastPage = await repository.findAll(largeDatasetSize - 50, 50);
      
      expect(firstPage).toHaveLength(50);
      expect(lastPage).toHaveLength(50);
    });
  });
});

/**
 * Helper function to create test users
 */
function createTestUser(username: string, role: UserRole, status: UserStatus = UserStatus.ACTIVE): User {
  return {
    id: uuidv4(),
    username,
    role,
    client_id: `client_${role.toLowerCase()}_${Date.now()}`,
    status,
    created_at: new Date(),
    updated_at: new Date()
  };
}
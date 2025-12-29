"use strict";
/**
 * Unit Tests for Repository Layer Data Consistency
 * Requirements: 4.4, 4.5, 4.6 - Test repository layer data consistency
 */
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const InMemoryUserRepository_1 = require("../../src/repositories/InMemoryUserRepository");
const InMemoryUserDatabase_1 = require("../../src/database/InMemoryUserDatabase");
const User_1 = require("../../src/models/User");
const uuid_1 = require("uuid");
(0, vitest_1.describe)('Repository Data Consistency', () => {
    let repository;
    let database;
    (0, vitest_1.beforeEach)(() => {
        database = new InMemoryUserDatabase_1.InMemoryUserDatabase();
        repository = new InMemoryUserRepository_1.InMemoryUserRepository(database);
    });
    (0, vitest_1.describe)('Data integrity constraints', () => {
        (0, vitest_1.it)('should maintain unique user IDs across operations', async () => {
            // Arrange
            const user1 = createTestUser('user1', User_1.UserRole.ADMIN);
            const user2 = createTestUser('user2', User_1.UserRole.MANAGER);
            // Act
            const saved1 = await repository.save(user1);
            const saved2 = await repository.save(user2);
            // Assert
            (0, vitest_1.expect)(saved1.id).not.toBe(saved2.id);
            (0, vitest_1.expect)(saved1.id).toBe(user1.id);
            (0, vitest_1.expect)(saved2.id).toBe(user2.id);
        });
        (0, vitest_1.it)('should enforce username uniqueness constraint', async () => {
            // Arrange
            const user1 = createTestUser('duplicate_user', User_1.UserRole.ADMIN);
            const user2 = createTestUser('duplicate_user', User_1.UserRole.MANAGER);
            // Act
            await repository.save(user1);
            // Assert
            await (0, vitest_1.expect)(repository.save(user2)).rejects.toThrow('Username already exists');
        });
        (0, vitest_1.it)('should maintain referential integrity after updates', async () => {
            // Arrange
            const user = createTestUser('test_user', User_1.UserRole.ADMIN);
            const savedUser = await repository.save(user);
            // Act
            const updatedUser = await repository.update(savedUser.id, { username: 'updated_user' });
            // Assert
            (0, vitest_1.expect)(updatedUser.id).toBe(savedUser.id);
            (0, vitest_1.expect)(updatedUser.client_id).toBe(savedUser.client_id);
            (0, vitest_1.expect)(updatedUser.username).toBe('updated_user');
            (0, vitest_1.expect)(updatedUser.created_at).toEqual(savedUser.created_at);
            (0, vitest_1.expect)(updatedUser.updated_at.getTime()).toBeGreaterThan(savedUser.updated_at.getTime());
        });
        (0, vitest_1.it)('should maintain data consistency during concurrent operations', async () => {
            // Arrange
            const users = Array.from({ length: 10 }, (_, i) => createTestUser(`concurrent_user_${i}`, User_1.UserRole.ADMIN));
            // Act - Concurrent saves
            const savePromises = users.map(user => repository.save(user));
            const savedUsers = await Promise.all(savePromises);
            // Assert
            (0, vitest_1.expect)(savedUsers).toHaveLength(10);
            const userIds = savedUsers.map(u => u.id);
            const uniqueIds = new Set(userIds);
            (0, vitest_1.expect)(uniqueIds.size).toBe(10); // All IDs should be unique
            const usernames = savedUsers.map(u => u.username);
            const uniqueUsernames = new Set(usernames);
            (0, vitest_1.expect)(uniqueUsernames.size).toBe(10); // All usernames should be unique
        });
    });
    (0, vitest_1.describe)('CRUD operation consistency', () => {
        (0, vitest_1.it)('should maintain consistent state after create operations', async () => {
            // Arrange
            const user = createTestUser('create_test', User_1.UserRole.ADMIN);
            // Act
            const savedUser = await repository.save(user);
            const retrievedUser = await repository.findById(savedUser.id);
            const allUsers = await repository.findAll(0, 10);
            const count = await repository.count();
            // Assert
            (0, vitest_1.expect)(retrievedUser).toEqual(savedUser);
            (0, vitest_1.expect)(allUsers).toContainEqual(savedUser);
            (0, vitest_1.expect)(count).toBe(1);
        });
        (0, vitest_1.it)('should maintain consistent state after update operations', async () => {
            // Arrange
            const user = createTestUser('update_test', User_1.UserRole.ADMIN);
            const savedUser = await repository.save(user);
            // Act
            const updateData = { username: 'updated_test', status: User_1.UserStatus.INACTIVE };
            const updatedUser = await repository.update(savedUser.id, updateData);
            const retrievedUser = await repository.findById(savedUser.id);
            const foundByUsername = await repository.findByUsername('updated_test');
            // Assert
            (0, vitest_1.expect)(updatedUser.username).toBe('updated_test');
            (0, vitest_1.expect)(updatedUser.status).toBe(User_1.UserStatus.INACTIVE);
            (0, vitest_1.expect)(retrievedUser).toEqual(updatedUser);
            (0, vitest_1.expect)(foundByUsername).toEqual(updatedUser);
        });
        (0, vitest_1.it)('should maintain consistent state after delete operations', async () => {
            // Arrange
            const user = createTestUser('delete_test', User_1.UserRole.ADMIN);
            const savedUser = await repository.save(user);
            // Act
            const deleteResult = await repository.delete(savedUser.id);
            const retrievedUser = await repository.findById(savedUser.id);
            const foundByUsername = await repository.findByUsername(savedUser.username);
            const allUsers = await repository.findAll(0, 10);
            const count = await repository.count();
            // Assert
            (0, vitest_1.expect)(deleteResult).toBe(true);
            (0, vitest_1.expect)(retrievedUser).toBeNull();
            (0, vitest_1.expect)(foundByUsername).toBeNull();
            (0, vitest_1.expect)(allUsers).not.toContainEqual(savedUser);
            (0, vitest_1.expect)(count).toBe(0);
        });
    });
    (0, vitest_1.describe)('Index consistency', () => {
        (0, vitest_1.it)('should maintain username index consistency', async () => {
            // Arrange
            const user = createTestUser('index_test', User_1.UserRole.ADMIN);
            const savedUser = await repository.save(user);
            // Act & Assert - Initial state
            let foundUser = await repository.findByUsername('index_test');
            (0, vitest_1.expect)(foundUser).toEqual(savedUser);
            // Act & Assert - After update
            const updatedUser = await repository.update(savedUser.id, { username: 'updated_index_test' });
            foundUser = await repository.findByUsername('updated_index_test');
            (0, vitest_1.expect)(foundUser).toEqual(updatedUser);
            // Old username should not be found
            const oldUsernameResult = await repository.findByUsername('index_test');
            (0, vitest_1.expect)(oldUsernameResult).toBeNull();
            // Act & Assert - After delete
            await repository.delete(updatedUser.id);
            foundUser = await repository.findByUsername('updated_index_test');
            (0, vitest_1.expect)(foundUser).toBeNull();
        });
        (0, vitest_1.it)('should handle username index updates correctly', async () => {
            // Arrange
            const user1 = createTestUser('user1', User_1.UserRole.ADMIN);
            const user2 = createTestUser('user2', User_1.UserRole.MANAGER);
            await repository.save(user1);
            await repository.save(user2);
            // Act - Update user1's username to user2's old username after user2 is updated
            await repository.update(user2.id, { username: 'user2_updated' });
            const updatedUser1 = await repository.update(user1.id, { username: 'user2' });
            // Assert
            const foundUser = await repository.findByUsername('user2');
            (0, vitest_1.expect)(foundUser).toEqual(updatedUser1);
        });
    });
    (0, vitest_1.describe)('Pagination consistency', () => {
        (0, vitest_1.it)('should maintain consistent pagination across operations', async () => {
            // Arrange
            const users = Array.from({ length: 25 }, (_, i) => createTestUser(`page_user_${i.toString().padStart(2, '0')}`, User_1.UserRole.ADMIN));
            for (const user of users) {
                await repository.save(user);
            }
            // Act & Assert - Test pagination consistency
            const page1 = await repository.findAll(0, 10);
            const page2 = await repository.findAll(10, 10);
            const page3 = await repository.findAll(20, 10);
            const totalCount = await repository.count();
            (0, vitest_1.expect)(page1).toHaveLength(10);
            (0, vitest_1.expect)(page2).toHaveLength(10);
            (0, vitest_1.expect)(page3).toHaveLength(5);
            (0, vitest_1.expect)(totalCount).toBe(25);
            // Ensure no duplicates across pages
            const allPagedUsers = [...page1, ...page2, ...page3];
            const uniqueIds = new Set(allPagedUsers.map(u => u.id));
            (0, vitest_1.expect)(uniqueIds.size).toBe(25);
        });
        (0, vitest_1.it)('should handle pagination edge cases consistently', async () => {
            // Arrange
            const user = createTestUser('single_user', User_1.UserRole.ADMIN);
            await repository.save(user);
            // Act & Assert - Test edge cases
            const emptyPage = await repository.findAll(10, 10); // Beyond available data
            const oversizedPage = await repository.findAll(0, 100); // Larger than dataset
            const zeroLimitPage = await repository.findAll(0, 0); // Zero limit
            (0, vitest_1.expect)(emptyPage).toHaveLength(0);
            (0, vitest_1.expect)(oversizedPage).toHaveLength(1);
            (0, vitest_1.expect)(zeroLimitPage).toHaveLength(0);
        });
    });
    (0, vitest_1.describe)('Transaction-like consistency', () => {
        (0, vitest_1.it)('should handle failed operations without corrupting data', async () => {
            // Arrange
            const user1 = createTestUser('consistent_user1', User_1.UserRole.ADMIN);
            const user2 = createTestUser('consistent_user2', User_1.UserRole.MANAGER);
            await repository.save(user1);
            // Act - Attempt to save user with duplicate username (should fail)
            const duplicateUser = createTestUser('consistent_user1', User_1.UserRole.EMPLOYEE);
            try {
                await repository.save(duplicateUser);
            }
            catch (error) {
                // Expected to fail
            }
            // Save a valid user after the failed operation
            await repository.save(user2);
            // Assert - Data should remain consistent
            const allUsers = await repository.findAll(0, 10);
            const count = await repository.count();
            (0, vitest_1.expect)(allUsers).toHaveLength(2);
            (0, vitest_1.expect)(count).toBe(2);
            (0, vitest_1.expect)(allUsers.map(u => u.username)).toEqual(['consistent_user1', 'consistent_user2']);
        });
        (0, vitest_1.it)('should maintain consistency during bulk operations', async () => {
            // Arrange
            const users = Array.from({ length: 5 }, (_, i) => createTestUser(`bulk_user_${i}`, User_1.UserRole.ADMIN));
            // Act - Bulk save
            const savedUsers = [];
            for (const user of users) {
                savedUsers.push(await repository.save(user));
            }
            // Act - Bulk update
            const updatePromises = savedUsers.map(user => repository.update(user.id, { status: User_1.UserStatus.INACTIVE }));
            const updatedUsers = await Promise.all(updatePromises);
            // Assert
            (0, vitest_1.expect)(updatedUsers).toHaveLength(5);
            updatedUsers.forEach(user => {
                (0, vitest_1.expect)(user.status).toBe(User_1.UserStatus.INACTIVE);
            });
            const allUsers = await repository.findAll(0, 10);
            (0, vitest_1.expect)(allUsers).toHaveLength(5);
            allUsers.forEach(user => {
                (0, vitest_1.expect)(user.status).toBe(User_1.UserStatus.INACTIVE);
            });
        });
    });
    (0, vitest_1.describe)('Data validation consistency', () => {
        (0, vitest_1.it)('should consistently validate data across all operations', async () => {
            // Arrange
            const validUser = createTestUser('valid_user', User_1.UserRole.ADMIN);
            const savedUser = await repository.save(validUser);
            // Act & Assert - Test invalid updates
            await (0, vitest_1.expect)(repository.update(savedUser.id, { username: '' })).rejects.toThrow();
            await (0, vitest_1.expect)(repository.update(savedUser.id, { role: 'INVALID_ROLE' })).rejects.toThrow();
            await (0, vitest_1.expect)(repository.update(savedUser.id, { status: 'INVALID_STATUS' })).rejects.toThrow();
            // Verify user remains unchanged after failed updates
            const unchangedUser = await repository.findById(savedUser.id);
            (0, vitest_1.expect)(unchangedUser).toEqual(savedUser);
        });
        (0, vitest_1.it)('should maintain timestamp consistency', async () => {
            // Arrange
            const user = createTestUser('timestamp_user', User_1.UserRole.ADMIN);
            const beforeSave = new Date();
            // Act
            const savedUser = await repository.save(user);
            const afterSave = new Date();
            // Assert - Creation timestamps
            (0, vitest_1.expect)(savedUser.created_at.getTime()).toBeGreaterThanOrEqual(beforeSave.getTime());
            (0, vitest_1.expect)(savedUser.created_at.getTime()).toBeLessThanOrEqual(afterSave.getTime());
            (0, vitest_1.expect)(savedUser.updated_at).toEqual(savedUser.created_at);
            // Act - Update
            const beforeUpdate = new Date();
            const updatedUser = await repository.update(savedUser.id, { username: 'updated_timestamp_user' });
            const afterUpdate = new Date();
            // Assert - Update timestamps
            (0, vitest_1.expect)(updatedUser.created_at).toEqual(savedUser.created_at); // Should not change
            (0, vitest_1.expect)(updatedUser.updated_at.getTime()).toBeGreaterThanOrEqual(beforeUpdate.getTime());
            (0, vitest_1.expect)(updatedUser.updated_at.getTime()).toBeLessThanOrEqual(afterUpdate.getTime());
            (0, vitest_1.expect)(updatedUser.updated_at.getTime()).toBeGreaterThan(savedUser.updated_at.getTime());
        });
    });
    (0, vitest_1.describe)('Memory management consistency', () => {
        (0, vitest_1.it)('should properly clean up deleted user data', async () => {
            // Arrange
            const user = createTestUser('cleanup_user', User_1.UserRole.ADMIN);
            const savedUser = await repository.save(user);
            // Act
            await repository.delete(savedUser.id);
            // Assert - All references should be cleaned up
            const byId = await repository.findById(savedUser.id);
            const byUsername = await repository.findByUsername(savedUser.username);
            const inList = await repository.findAll(0, 10);
            const count = await repository.count();
            (0, vitest_1.expect)(byId).toBeNull();
            (0, vitest_1.expect)(byUsername).toBeNull();
            (0, vitest_1.expect)(inList).not.toContainEqual(savedUser);
            (0, vitest_1.expect)(count).toBe(0);
        });
        (0, vitest_1.it)('should handle large datasets consistently', async () => {
            // Arrange & Act - Create large dataset
            const largeDatasetSize = 1000;
            const users = [];
            for (let i = 0; i < largeDatasetSize; i++) {
                const user = createTestUser(`large_user_${i}`, User_1.UserRole.ADMIN);
                users.push(await repository.save(user));
            }
            // Assert - Verify consistency
            const count = await repository.count();
            (0, vitest_1.expect)(count).toBe(largeDatasetSize);
            // Test random access
            const randomIndex = Math.floor(Math.random() * largeDatasetSize);
            const randomUser = users[randomIndex];
            if (randomUser) {
                const foundUser = await repository.findById(randomUser.id);
                (0, vitest_1.expect)(foundUser).toEqual(randomUser);
            }
            // Test pagination with large dataset
            const firstPage = await repository.findAll(0, 50);
            const lastPage = await repository.findAll(largeDatasetSize - 50, 50);
            (0, vitest_1.expect)(firstPage).toHaveLength(50);
            (0, vitest_1.expect)(lastPage).toHaveLength(50);
        });
    });
});
/**
 * Helper function to create test users
 */
function createTestUser(username, role, status = User_1.UserStatus.ACTIVE) {
    return {
        id: (0, uuid_1.v4)(),
        username,
        role,
        client_id: `client_${role.toLowerCase()}_${Date.now()}`,
        status,
        created_at: new Date(),
        updated_at: new Date()
    };
}
//# sourceMappingURL=repository-data-consistency.test.js.map
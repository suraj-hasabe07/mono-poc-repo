"use strict";
/**
 * Unit Tests for Service Layer Business Logic Edge Cases
 * Requirements: 4.4, 4.5, 4.6 - Test service layer business logic edge cases
 */
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const UserService_1 = require("../../src/services/UserService");
const User_1 = require("../../src/models/User");
const errors_1 = require("../../src/types/errors");
// Mock the UserRepository
const mockUserRepository = {
    save: vitest_1.vi.fn(),
    findById: vitest_1.vi.fn(),
    findAll: vitest_1.vi.fn(),
    update: vitest_1.vi.fn(),
    delete: vitest_1.vi.fn(),
    findByUsername: vitest_1.vi.fn(),
    count: vitest_1.vi.fn()
};
(0, vitest_1.describe)('UserService Business Logic Edge Cases', () => {
    let userService;
    (0, vitest_1.beforeEach)(() => {
        vitest_1.vi.clearAllMocks();
        userService = new UserService_1.UserService(mockUserRepository);
    });
    (0, vitest_1.describe)('Client ID assignment logic', () => {
        (0, vitest_1.it)('should assign correct client_id for ADMIN role', async () => {
            // Arrange
            const userData = { username: 'admin_user', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const result = await userService.createUser(userData);
            // Assert
            (0, vitest_1.expect)(result.client_id).toMatch(/^client_admin_\d+$/);
            (0, vitest_1.expect)(mockUserRepository.save).toHaveBeenCalledWith(vitest_1.expect.objectContaining({
                client_id: vitest_1.expect.stringMatching(/^client_admin_\d+$/)
            }));
        });
        (0, vitest_1.it)('should assign correct client_id for MANAGER role', async () => {
            // Arrange
            const userData = { username: 'manager_user', role: User_1.UserRole.MANAGER, status: User_1.UserStatus.ACTIVE };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const result = await userService.createUser(userData);
            // Assert
            (0, vitest_1.expect)(result.client_id).toMatch(/^client_manager_\d+$/);
        });
        (0, vitest_1.it)('should assign correct client_id for EMPLOYEE role', async () => {
            // Arrange
            const userData = { username: 'employee_user', role: User_1.UserRole.EMPLOYEE, status: User_1.UserStatus.ACTIVE };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const result = await userService.createUser(userData);
            // Assert
            (0, vitest_1.expect)(result.client_id).toMatch(/^client_employee_\d+$/);
        });
        (0, vitest_1.it)('should generate unique client_id for concurrent requests', async () => {
            // Arrange
            const userData1 = { username: 'user1', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            const userData2 = { username: 'user2', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const [result1, result2] = await Promise.all([
                userService.createUser(userData1),
                userService.createUser(userData2)
            ]);
            // Assert
            (0, vitest_1.expect)(result1.client_id).not.toBe(result2.client_id);
            (0, vitest_1.expect)(result1.client_id).toMatch(/^client_admin_\d+$/);
            (0, vitest_1.expect)(result2.client_id).toMatch(/^client_admin_\d+$/);
        });
    });
    (0, vitest_1.describe)('Username validation edge cases', () => {
        (0, vitest_1.it)('should reject username with only whitespace', async () => {
            // Arrange
            const userData = { username: '   ', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Username cannot be empty or only whitespace');
        });
        (0, vitest_1.it)('should reject username with special characters', async () => {
            // Arrange
            const userData = { username: 'user@domain.com', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Username can only contain letters, numbers, and underscores');
        });
        (0, vitest_1.it)('should reject username that is too short', async () => {
            // Arrange
            const userData = { username: 'ab', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Username must be between 3 and 50 characters');
        });
        (0, vitest_1.it)('should reject username that is too long', async () => {
            // Arrange
            const userData = { username: 'a'.repeat(51), role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Username must be between 3 and 50 characters');
        });
        (0, vitest_1.it)('should handle case-insensitive username uniqueness', async () => {
            // Arrange
            const existingUser = { id: '1', username: 'TestUser', role: User_1.UserRole.ADMIN };
            const userData = { username: 'testuser', role: User_1.UserRole.MANAGER, status: User_1.UserStatus.ACTIVE };
            mockUserRepository.findByUsername.mockResolvedValue(existingUser);
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ConflictError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Username already exists');
        });
        (0, vitest_1.it)('should trim whitespace from username', async () => {
            // Arrange
            const userData = { username: '  valid_user  ', role: User_1.UserRole.ADMIN, status: User_1.UserStatus.ACTIVE };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const result = await userService.createUser(userData);
            // Assert
            (0, vitest_1.expect)(result.username).toBe('valid_user');
            (0, vitest_1.expect)(mockUserRepository.save).toHaveBeenCalledWith(vitest_1.expect.objectContaining({
                username: 'valid_user'
            }));
        });
    });
    (0, vitest_1.describe)('Role validation edge cases', () => {
        (0, vitest_1.it)('should reject invalid role values', async () => {
            // Arrange
            const userData = { username: 'test_user', role: 'INVALID_ROLE', status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Invalid role');
        });
        (0, vitest_1.it)('should reject null or undefined role', async () => {
            // Arrange
            const userData = { username: 'test_user', role: null, status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Role is required');
        });
        (0, vitest_1.it)('should handle role case sensitivity', async () => {
            // Arrange
            const userData = { username: 'test_user', role: 'admin', status: User_1.UserStatus.ACTIVE };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Invalid role');
        });
    });
    (0, vitest_1.describe)('Status validation edge cases', () => {
        (0, vitest_1.it)('should default to ACTIVE status when not provided', async () => {
            // Arrange
            const userData = { username: 'test_user', role: User_1.UserRole.ADMIN };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const result = await userService.createUser(userData);
            // Assert
            (0, vitest_1.expect)(result.status).toBe(User_1.UserStatus.ACTIVE);
        });
        (0, vitest_1.it)('should reject invalid status values', async () => {
            // Arrange
            const userData = { username: 'test_user', role: User_1.UserRole.ADMIN, status: 'INVALID_STATUS' };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow('Invalid status');
        });
        (0, vitest_1.it)('should allow all valid status transitions', async () => {
            // Arrange
            const existingUser = {
                id: '1',
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_admin_1'
            };
            mockUserRepository.findById.mockResolvedValue(existingUser);
            mockUserRepository.update.mockImplementation(async (id, updates) => ({ ...existingUser, ...updates }));
            // Act & Assert - Test all status transitions
            const statusTransitions = [
                { from: User_1.UserStatus.ACTIVE, to: User_1.UserStatus.INACTIVE },
                { from: User_1.UserStatus.ACTIVE, to: User_1.UserStatus.SUSPENDED },
                { from: User_1.UserStatus.INACTIVE, to: User_1.UserStatus.ACTIVE },
                { from: User_1.UserStatus.INACTIVE, to: User_1.UserStatus.SUSPENDED },
                { from: User_1.UserStatus.SUSPENDED, to: User_1.UserStatus.ACTIVE },
                { from: User_1.UserStatus.SUSPENDED, to: User_1.UserStatus.INACTIVE }
            ];
            for (const transition of statusTransitions) {
                existingUser.status = transition.from;
                const result = await userService.updateUser('1', { status: transition.to });
                (0, vitest_1.expect)(result.status).toBe(transition.to);
            }
        });
    });
    (0, vitest_1.describe)('Update operation edge cases', () => {
        (0, vitest_1.it)('should prevent modification of immutable fields', async () => {
            // Arrange
            const existingUser = {
                id: '1',
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_admin_1'
            };
            mockUserRepository.findById.mockResolvedValue(existingUser);
            // Act & Assert - Test immutable field modifications
            await (0, vitest_1.expect)(userService.updateUser('1', { id: 'new-id' })).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.updateUser('1', { client_id: 'new-client-id' })).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.updateUser('1', { created_at: new Date() })).rejects.toThrow(errors_1.ValidationError);
        });
        (0, vitest_1.it)('should handle empty update requests', async () => {
            // Arrange
            const existingUser = {
                id: '1',
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_admin_1'
            };
            mockUserRepository.findById.mockResolvedValue(existingUser);
            // Act & Assert
            await (0, vitest_1.expect)(userService.updateUser('1', {})).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.updateUser('1', {})).rejects.toThrow('At least one field must be provided for update');
        });
        (0, vitest_1.it)('should handle concurrent updates gracefully', async () => {
            // Arrange
            const existingUser = {
                id: '1',
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_admin_1',
                updated_at: new Date('2023-01-01')
            };
            mockUserRepository.findById.mockResolvedValue(existingUser);
            mockUserRepository.update.mockRejectedValue(new errors_1.ConflictError('User was modified by another process'));
            // Act & Assert
            await (0, vitest_1.expect)(userService.updateUser('1', { username: 'updated_user' })).rejects.toThrow(errors_1.ConflictError);
            await (0, vitest_1.expect)(userService.updateUser('1', { username: 'updated_user' })).rejects.toThrow('User was modified by another process');
        });
        (0, vitest_1.it)('should validate username uniqueness on update', async () => {
            // Arrange
            const existingUser = {
                id: '1',
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_admin_1'
            };
            const conflictingUser = {
                id: '2',
                username: 'existing_user',
                role: User_1.UserRole.MANAGER,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_manager_1'
            };
            mockUserRepository.findById.mockResolvedValue(existingUser);
            mockUserRepository.findByUsername.mockResolvedValue(conflictingUser);
            // Act & Assert
            await (0, vitest_1.expect)(userService.updateUser('1', { username: 'existing_user' })).rejects.toThrow(errors_1.ConflictError);
            await (0, vitest_1.expect)(userService.updateUser('1', { username: 'existing_user' })).rejects.toThrow('Username already exists');
        });
    });
    (0, vitest_1.describe)('Deletion edge cases', () => {
        (0, vitest_1.it)('should handle deletion of non-existent user', async () => {
            // Arrange
            mockUserRepository.findById.mockResolvedValue(null);
            // Act & Assert
            await (0, vitest_1.expect)(userService.deleteUser('non-existent-id')).rejects.toThrow(errors_1.NotFoundError);
            await (0, vitest_1.expect)(userService.deleteUser('non-existent-id')).rejects.toThrow('User not found');
        });
        (0, vitest_1.it)('should handle repository deletion failures', async () => {
            // Arrange
            const existingUser = {
                id: '1',
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: 'client_admin_1'
            };
            mockUserRepository.findById.mockResolvedValue(existingUser);
            mockUserRepository.delete.mockResolvedValue(false); // Deletion failed
            // Act & Assert
            await (0, vitest_1.expect)(userService.deleteUser('1')).rejects.toThrow(Error);
            await (0, vitest_1.expect)(userService.deleteUser('1')).rejects.toThrow('Failed to delete user');
        });
    });
    (0, vitest_1.describe)('Pagination edge cases', () => {
        (0, vitest_1.it)('should handle invalid pagination parameters', async () => {
            // Act & Assert
            await (0, vitest_1.expect)(userService.getAllUsers(-1, 20)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.getAllUsers(1, 0)).rejects.toThrow(errors_1.ValidationError);
            await (0, vitest_1.expect)(userService.getAllUsers(1, 101)).rejects.toThrow(errors_1.ValidationError);
        });
        (0, vitest_1.it)('should handle empty result sets', async () => {
            // Arrange
            mockUserRepository.findAll.mockResolvedValue([]);
            mockUserRepository.count.mockResolvedValue(0);
            // Act
            const result = await userService.getAllUsers(1, 20);
            // Assert
            (0, vitest_1.expect)(result.users).toEqual([]);
            (0, vitest_1.expect)(result.pagination.total).toBe(0);
            (0, vitest_1.expect)(result.pagination.totalPages).toBe(0);
        });
        (0, vitest_1.it)('should calculate pagination metadata correctly', async () => {
            // Arrange
            const mockUsers = Array.from({ length: 5 }, (_, i) => ({
                id: `${i + 1}`,
                username: `user${i + 1}`,
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE,
                client_id: `client_admin_${i + 1}`
            }));
            mockUserRepository.findAll.mockResolvedValue(mockUsers);
            mockUserRepository.count.mockResolvedValue(25);
            // Act
            const result = await userService.getAllUsers(2, 5);
            // Assert
            (0, vitest_1.expect)(result.pagination).toEqual({
                total: 25,
                page: 2,
                limit: 5,
                totalPages: 5
            });
        });
    });
    (0, vitest_1.describe)('Data sanitization edge cases', () => {
        (0, vitest_1.it)('should sanitize user input data', async () => {
            // Arrange
            const userData = {
                username: '  Test_User  ',
                role: User_1.UserRole.ADMIN,
                status: User_1.UserStatus.ACTIVE
            };
            mockUserRepository.findByUsername.mockResolvedValue(null);
            mockUserRepository.save.mockImplementation(async (user) => user);
            // Act
            const result = await userService.createUser(userData);
            // Assert
            (0, vitest_1.expect)(result.username).toBe('Test_User'); // Trimmed
            (0, vitest_1.expect)(mockUserRepository.save).toHaveBeenCalledWith(vitest_1.expect.objectContaining({
                username: 'Test_User'
            }));
        });
        (0, vitest_1.it)('should handle null and undefined values gracefully', async () => {
            // Arrange
            const userData = {
                username: 'test_user',
                role: User_1.UserRole.ADMIN,
                status: null
            };
            // Act & Assert
            await (0, vitest_1.expect)(userService.createUser(userData)).rejects.toThrow(errors_1.ValidationError);
        });
    });
});
//# sourceMappingURL=service-business-logic.test.js.map
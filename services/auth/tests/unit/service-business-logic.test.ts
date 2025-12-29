/**
 * Unit Tests for Service Layer Business Logic Edge Cases
 * Requirements: 4.4, 4.5, 4.6 - Test service layer business logic edge cases
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserService } from '../../src/services/UserService';
import { UserRepository } from '../../src/interfaces/UserRepository';
import { User, UserRole, UserStatus } from '../../src/models/User';
import { ValidationError, NotFoundError, ConflictError } from '../../src/types/errors';

// Mock the UserRepository
const mockUserRepository: vi.Mocked<UserRepository> = {
  save: vi.fn(),
  findById: vi.fn(),
  findAll: vi.fn(),
  update: vi.fn(),
  delete: vi.fn(),
  findByUsername: vi.fn(),
  count: vi.fn()
};

describe('UserService Business Logic Edge Cases', () => {
  let userService: UserService;

  beforeEach(() => {
    vi.clearAllMocks();
    userService = new UserService(mockUserRepository);
  });

  describe('Client ID assignment logic', () => {
    it('should assign correct client_id for ADMIN role', async () => {
      // Arrange
      const userData = { username: 'admin_user', role: UserRole.ADMIN, status: UserStatus.ACTIVE };
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const result = await userService.createUser(userData);

      // Assert
      expect(result.client_id).toMatch(/^client_admin_\d+$/);
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          client_id: expect.stringMatching(/^client_admin_\d+$/)
        })
      );
    });

    it('should assign correct client_id for MANAGER role', async () => {
      // Arrange
      const userData = { username: 'manager_user', role: UserRole.MANAGER, status: UserStatus.ACTIVE };
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const result = await userService.createUser(userData);

      // Assert
      expect(result.client_id).toMatch(/^client_manager_\d+$/);
    });

    it('should assign correct client_id for EMPLOYEE role', async () => {
      // Arrange
      const userData = { username: 'employee_user', role: UserRole.EMPLOYEE, status: UserStatus.ACTIVE };
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const result = await userService.createUser(userData);

      // Assert
      expect(result.client_id).toMatch(/^client_employee_\d+$/);
    });

    it('should generate unique client_id for concurrent requests', async () => {
      // Arrange
      const userData1 = { username: 'user1', role: UserRole.ADMIN, status: UserStatus.ACTIVE };
      const userData2 = { username: 'user2', role: UserRole.ADMIN, status: UserStatus.ACTIVE };
      
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const [result1, result2] = await Promise.all([
        userService.createUser(userData1),
        userService.createUser(userData2)
      ]);

      // Assert
      expect(result1.client_id).not.toBe(result2.client_id);
      expect(result1.client_id).toMatch(/^client_admin_\d+$/);
      expect(result2.client_id).toMatch(/^client_admin_\d+$/);
    });
  });

  describe('Username validation edge cases', () => {
    it('should reject username with only whitespace', async () => {
      // Arrange
      const userData = { username: '   ', role: UserRole.ADMIN, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Username cannot be empty or only whitespace');
    });

    it('should reject username with special characters', async () => {
      // Arrange
      const userData = { username: 'user@domain.com', role: UserRole.ADMIN, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Username can only contain letters, numbers, and underscores');
    });

    it('should reject username that is too short', async () => {
      // Arrange
      const userData = { username: 'ab', role: UserRole.ADMIN, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Username must be between 3 and 50 characters');
    });

    it('should reject username that is too long', async () => {
      // Arrange
      const userData = { username: 'a'.repeat(51), role: UserRole.ADMIN, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Username must be between 3 and 50 characters');
    });

    it('should handle case-insensitive username uniqueness', async () => {
      // Arrange
      const existingUser = { id: '1', username: 'TestUser', role: UserRole.ADMIN } as User;
      const userData = { username: 'testuser', role: UserRole.MANAGER, status: UserStatus.ACTIVE };
      
      mockUserRepository.findByUsername.mockResolvedValue(existingUser);

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ConflictError);
      await expect(userService.createUser(userData)).rejects.toThrow('Username already exists');
    });

    it('should trim whitespace from username', async () => {
      // Arrange
      const userData = { username: '  valid_user  ', role: UserRole.ADMIN, status: UserStatus.ACTIVE };
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const result = await userService.createUser(userData);

      // Assert
      expect(result.username).toBe('valid_user');
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'valid_user'
        })
      );
    });
  });

  describe('Role validation edge cases', () => {
    it('should reject invalid role values', async () => {
      // Arrange
      const userData = { username: 'test_user', role: 'INVALID_ROLE' as UserRole, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Invalid role');
    });

    it('should reject null or undefined role', async () => {
      // Arrange
      const userData = { username: 'test_user', role: null as any, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Role is required');
    });

    it('should handle role case sensitivity', async () => {
      // Arrange
      const userData = { username: 'test_user', role: 'admin' as UserRole, status: UserStatus.ACTIVE };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Invalid role');
    });
  });

  describe('Status validation edge cases', () => {
    it('should default to ACTIVE status when not provided', async () => {
      // Arrange
      const userData = { username: 'test_user', role: UserRole.ADMIN };
      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const result = await userService.createUser(userData);

      // Assert
      expect(result.status).toBe(UserStatus.ACTIVE);
    });

    it('should reject invalid status values', async () => {
      // Arrange
      const userData = { username: 'test_user', role: UserRole.ADMIN, status: 'INVALID_STATUS' as UserStatus };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
      await expect(userService.createUser(userData)).rejects.toThrow('Invalid status');
    });

    it('should allow all valid status transitions', async () => {
      // Arrange
      const existingUser = {
        id: '1',
        username: 'test_user',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: 'client_admin_1'
      } as User;

      mockUserRepository.findById.mockResolvedValue(existingUser);
      mockUserRepository.update.mockImplementation(async (id, updates) => ({ ...existingUser, ...updates }));

      // Act & Assert - Test all status transitions
      const statusTransitions = [
        { from: UserStatus.ACTIVE, to: UserStatus.INACTIVE },
        { from: UserStatus.ACTIVE, to: UserStatus.SUSPENDED },
        { from: UserStatus.INACTIVE, to: UserStatus.ACTIVE },
        { from: UserStatus.INACTIVE, to: UserStatus.SUSPENDED },
        { from: UserStatus.SUSPENDED, to: UserStatus.ACTIVE },
        { from: UserStatus.SUSPENDED, to: UserStatus.INACTIVE }
      ];

      for (const transition of statusTransitions) {
        existingUser.status = transition.from;
        const result = await userService.updateUser('1', { status: transition.to });
        expect(result.status).toBe(transition.to);
      }
    });
  });

  describe('Update operation edge cases', () => {
    it('should prevent modification of immutable fields', async () => {
      // Arrange
      const existingUser = {
        id: '1',
        username: 'test_user',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: 'client_admin_1'
      } as User;

      mockUserRepository.findById.mockResolvedValue(existingUser);

      // Act & Assert - Test immutable field modifications
      await expect(userService.updateUser('1', { id: 'new-id' } as any)).rejects.toThrow(ValidationError);
      await expect(userService.updateUser('1', { client_id: 'new-client-id' } as any)).rejects.toThrow(ValidationError);
      await expect(userService.updateUser('1', { created_at: new Date() } as any)).rejects.toThrow(ValidationError);
    });

    it('should handle empty update requests', async () => {
      // Arrange
      const existingUser = {
        id: '1',
        username: 'test_user',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: 'client_admin_1'
      } as User;

      mockUserRepository.findById.mockResolvedValue(existingUser);

      // Act & Assert
      await expect(userService.updateUser('1', {})).rejects.toThrow(ValidationError);
      await expect(userService.updateUser('1', {})).rejects.toThrow('At least one field must be provided for update');
    });

    it('should handle concurrent updates gracefully', async () => {
      // Arrange
      const existingUser = {
        id: '1',
        username: 'test_user',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: 'client_admin_1',
        updated_at: new Date('2023-01-01')
      } as User;

      mockUserRepository.findById.mockResolvedValue(existingUser);
      mockUserRepository.update.mockRejectedValue(new ConflictError('User was modified by another process'));

      // Act & Assert
      await expect(userService.updateUser('1', { username: 'updated_user' })).rejects.toThrow(ConflictError);
      await expect(userService.updateUser('1', { username: 'updated_user' })).rejects.toThrow('User was modified by another process');
    });

    it('should validate username uniqueness on update', async () => {
      // Arrange
      const existingUser = {
        id: '1',
        username: 'test_user',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: 'client_admin_1'
      } as User;

      const conflictingUser = {
        id: '2',
        username: 'existing_user',
        role: UserRole.MANAGER,
        status: UserStatus.ACTIVE,
        client_id: 'client_manager_1'
      } as User;

      mockUserRepository.findById.mockResolvedValue(existingUser);
      mockUserRepository.findByUsername.mockResolvedValue(conflictingUser);

      // Act & Assert
      await expect(userService.updateUser('1', { username: 'existing_user' })).rejects.toThrow(ConflictError);
      await expect(userService.updateUser('1', { username: 'existing_user' })).rejects.toThrow('Username already exists');
    });
  });

  describe('Deletion edge cases', () => {
    it('should handle deletion of non-existent user', async () => {
      // Arrange
      mockUserRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(userService.deleteUser('non-existent-id')).rejects.toThrow(NotFoundError);
      await expect(userService.deleteUser('non-existent-id')).rejects.toThrow('User not found');
    });

    it('should handle repository deletion failures', async () => {
      // Arrange
      const existingUser = {
        id: '1',
        username: 'test_user',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: 'client_admin_1'
      } as User;

      mockUserRepository.findById.mockResolvedValue(existingUser);
      mockUserRepository.delete.mockResolvedValue(false); // Deletion failed

      // Act & Assert
      await expect(userService.deleteUser('1')).rejects.toThrow(Error);
      await expect(userService.deleteUser('1')).rejects.toThrow('Failed to delete user');
    });
  });

  describe('Pagination edge cases', () => {
    it('should handle invalid pagination parameters', async () => {
      // Act & Assert
      await expect(userService.getAllUsers(-1, 20)).rejects.toThrow(ValidationError);
      await expect(userService.getAllUsers(1, 0)).rejects.toThrow(ValidationError);
      await expect(userService.getAllUsers(1, 101)).rejects.toThrow(ValidationError);
    });

    it('should handle empty result sets', async () => {
      // Arrange
      mockUserRepository.findAll.mockResolvedValue([]);
      mockUserRepository.count.mockResolvedValue(0);

      // Act
      const result = await userService.getAllUsers(1, 20);

      // Assert
      expect(result.users).toEqual([]);
      expect(result.pagination.total).toBe(0);
      expect(result.pagination.totalPages).toBe(0);
    });

    it('should calculate pagination metadata correctly', async () => {
      // Arrange
      const mockUsers = Array.from({ length: 5 }, (_, i) => ({
        id: `${i + 1}`,
        username: `user${i + 1}`,
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
        client_id: `client_admin_${i + 1}`
      })) as User[];

      mockUserRepository.findAll.mockResolvedValue(mockUsers);
      mockUserRepository.count.mockResolvedValue(25);

      // Act
      const result = await userService.getAllUsers(2, 5);

      // Assert
      expect(result.pagination).toEqual({
        total: 25,
        page: 2,
        limit: 5,
        totalPages: 5
      });
    });
  });

  describe('Data sanitization edge cases', () => {
    it('should sanitize user input data', async () => {
      // Arrange
      const userData = {
        username: '  Test_User  ',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE
      };

      mockUserRepository.findByUsername.mockResolvedValue(null);
      mockUserRepository.save.mockImplementation(async (user) => user);

      // Act
      const result = await userService.createUser(userData);

      // Assert
      expect(result.username).toBe('Test_User'); // Trimmed
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'Test_User'
        })
      );
    });

    it('should handle null and undefined values gracefully', async () => {
      // Arrange
      const userData = {
        username: 'test_user',
        role: UserRole.ADMIN,
        status: null as any
      };

      // Act & Assert
      await expect(userService.createUser(userData)).rejects.toThrow(ValidationError);
    });
  });
});
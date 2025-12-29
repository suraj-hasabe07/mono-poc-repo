/**
 * Positive Scenario Tests (P-1 through P-5)
 * Validates Requirements 8.1, 8.2, 8.3, 8.4, 8.5
 * 
 * These tests validate the positive scenarios for the User CRUD API:
 * P-1: POST /users (ADMIN) → 201
 * P-2: GET /users/{id} (ADMIN) → 200  
 * P-3: GET /users (ADMIN) → 200
 * P-4: PUT /users/{id} (ADMIN) → 200
 * P-5: DELETE /users/{id} (ADMIN) → 204 + GET returns 404
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserController } from '../src/controllers/UserController';
import { UserService } from '../src/services/UserService';
import { InMemoryUserRepository } from '../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../src/database/InMemoryUserDatabase';
import { generateTestTokens } from './utils/test-token-generator';
import { User } from '../src/models/User';

describe('Positive Scenario Tests (P-1 through P-5)', () => {
  let userController: UserController;
  let userService: UserService;
  let userRepository: InMemoryUserRepository;
  let database: InMemoryUserDatabase;
  let tokens: any;

  beforeEach(() => {
    // Set up fresh instances for each test
    database = new InMemoryUserDatabase();
    userRepository = new InMemoryUserRepository(database);
    userService = new UserService(userRepository);
    userController = new UserController(userService);
    tokens = generateTestTokens();
  });

  describe('P-1: POST /users (ADMIN) → 201', () => {
    it('should create a new user and return 201 with user data when ADMIN token is provided', async () => {
      // Arrange
      const userData = {
        username: 'testuser_p1',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: userData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(201);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          id: expect.any(String),
          username: 'testuser_p1',
          role: 'MANAGER',
          status: 'ACTIVE',
          client_id: expect.any(String)
        })
      );
    });

    it('should auto-generate id and client_id for created user', async () => {
      // Arrange
      const userData = {
        username: 'testuser_p1_auto',
        role: 'EMPLOYEE' as const,
        status: 'ACTIVE' as const
      };

      // Act
      const createdUser = await userService.createUser(userData);

      // Assert
      expect(createdUser.id).toBeDefined();
      expect(createdUser.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(createdUser.client_id).toBeDefined();
      expect(createdUser.client_id).toMatch(/^CLIENT_/);
    });
  });

  describe('P-2: GET /users/{id} (ADMIN) → 200', () => {
    it('should return specific user by ID with 200 status when ADMIN token is provided', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_p2',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const mockRequest = {
        params: { id: createdUser.id },
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.getUserById(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          id: createdUser.id,
          username: 'testuser_p2',
          role: 'MANAGER',
          status: 'ACTIVE'
        })
      );
    });

    it('should return the exact user data that was created', async () => {
      // Arrange
      const userData = {
        username: 'testuser_p2_exact',
        role: 'EMPLOYEE' as const,
        status: 'INACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      // Act
      const retrievedUser = await userService.getUserById(createdUser.id);

      // Assert
      expect(retrievedUser).toEqual(createdUser);
      expect(retrievedUser?.username).toBe('testuser_p2_exact');
      expect(retrievedUser?.role).toBe('EMPLOYEE');
      expect(retrievedUser?.status).toBe('INACTIVE');
    });
  });

  describe('P-3: GET /users (ADMIN) → 200', () => {
    it('should return list of all users with pagination when ADMIN token is provided', async () => {
      // Arrange - Create multiple users
      const users = [
        { username: 'user1_p3', role: 'ADMIN' as const, status: 'ACTIVE' as const },
        { username: 'user2_p3', role: 'MANAGER' as const, status: 'ACTIVE' as const },
        { username: 'user3_p3', role: 'EMPLOYEE' as const, status: 'INACTIVE' as const }
      ];

      for (const userData of users) {
        await userService.createUser(userData);
      }

      const mockRequest = {
        query: { page: '1', limit: '10' },
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.getAllUsers(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          users: expect.arrayContaining([
            expect.objectContaining({ username: 'user1_p3' }),
            expect.objectContaining({ username: 'user2_p3' }),
            expect.objectContaining({ username: 'user3_p3' })
          ]),
          pagination: expect.objectContaining({
            total: 3,
            page: 1,
            limit: 10,
            totalPages: 1
          })
        })
      );
    });

    it('should return all users with proper pagination metadata', async () => {
      // Arrange - Create users
      const userData = {
        username: 'testuser_p3_pagination',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      await userService.createUser(userData);

      // Act
      const result = await userService.getAllUsers({ page: 1, limit: 10 });

      // Assert
      expect(result.users).toHaveLength(1);
      expect(result.pagination).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1
      });
      expect(result.users[0].username).toBe('testuser_p3_pagination');
    });
  });

  describe('P-4: PUT /users/{id} (ADMIN) → 200', () => {
    it('should update user and return 200 with updated data when ADMIN token is provided', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_p4',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const updateData = {
        username: 'testuser_p4_updated',
        status: 'INACTIVE' as const
      };

      const mockRequest = {
        params: { id: createdUser.id },
        body: updateData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.updateUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(200);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          id: createdUser.id,
          username: 'testuser_p4_updated',
          role: 'MANAGER', // Should remain unchanged
          status: 'INACTIVE',
          client_id: createdUser.client_id // Should remain unchanged
        })
      );
    });

    it('should preserve immutable fields (id, client_id) during update', async () => {
      // Arrange
      const userData = {
        username: 'testuser_p4_immutable',
        role: 'EMPLOYEE' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);
      const originalId = createdUser.id;
      const originalClientId = createdUser.client_id;

      const updateData = {
        username: 'testuser_p4_immutable_updated',
        role: 'MANAGER' as const
      };

      // Act
      const updatedUser = await userService.updateUser(createdUser.id, updateData);

      // Assert
      expect(updatedUser.id).toBe(originalId);
      expect(updatedUser.client_id).toBe(originalClientId);
      expect(updatedUser.username).toBe('testuser_p4_immutable_updated');
      expect(updatedUser.role).toBe('MANAGER');
    });
  });

  describe('P-5: DELETE /users/{id} (ADMIN) → 204 + GET returns 404', () => {
    it('should delete user and return 204, then GET should return 404', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_p5',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const deleteRequest = {
        params: { id: createdUser.id },
        user: { role: 'ADMIN' }
      } as any;

      const deleteResponse = {
        status: vi.fn().mockReturnThis(),
        send: vi.fn()
      } as any;

      const getRequest = {
        params: { id: createdUser.id },
        user: { role: 'ADMIN' }
      } as any;

      const getResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act - Delete the user
      await userController.deleteUser(deleteRequest, deleteResponse);

      // Assert - Delete should return 204
      expect(deleteResponse.status).toHaveBeenCalledWith(204);
      expect(deleteResponse.send).toHaveBeenCalled();

      // Act - Try to get the deleted user
      await userController.getUserById(getRequest, getResponse);

      // Assert - GET should return 404
      expect(getResponse.status).toHaveBeenCalledWith(404);
      expect(getResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'USER_NOT_FOUND',
            message: expect.stringContaining('not found')
          })
        })
      );
    });

    it('should completely remove user from database after deletion', async () => {
      // Arrange
      const userData = {
        username: 'testuser_p5_removal',
        role: 'EMPLOYEE' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      // Verify user exists
      const userBeforeDelete = await userService.getUserById(createdUser.id);
      expect(userBeforeDelete).toBeDefined();

      // Act - Delete the user
      await userService.deleteUser(createdUser.id);

      // Assert - User should not exist
      const userAfterDelete = await userService.getUserById(createdUser.id);
      expect(userAfterDelete).toBeNull();
    });

    it('should handle the complete P-5 scenario flow', async () => {
      // Arrange
      const userData = {
        username: 'testuser_p5_flow',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };

      // Act & Assert - Complete flow
      // 1. Create user
      const createdUser = await userService.createUser(userData);
      expect(createdUser.id).toBeDefined();

      // 2. Verify user exists
      const retrievedUser = await userService.getUserById(createdUser.id);
      expect(retrievedUser).toEqual(createdUser);

      // 3. Delete user
      await userService.deleteUser(createdUser.id);

      // 4. Verify user no longer exists (should return null, not throw)
      const deletedUser = await userService.getUserById(createdUser.id);
      expect(deletedUser).toBeNull();
    });
  });

  describe('Integration: Complete Positive Scenario Flow', () => {
    it('should execute all positive scenarios (P-1 through P-5) in sequence', async () => {
      // P-1: Create user
      const userData = {
        username: 'integration_test_user',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);
      expect(createdUser.id).toBeDefined();
      expect(createdUser.username).toBe('integration_test_user');

      // P-2: Get user by ID
      const retrievedUser = await userService.getUserById(createdUser.id);
      expect(retrievedUser).toEqual(createdUser);

      // P-3: Get all users (should include our user)
      const allUsers = await userService.getAllUsers({ page: 1, limit: 10 });
      expect(allUsers.users).toContainEqual(createdUser);
      expect(allUsers.pagination.total).toBeGreaterThanOrEqual(1);

      // P-4: Update user
      const updateData = {
        username: 'integration_test_user_updated',
        status: 'INACTIVE' as const
      };
      const updatedUser = await userService.updateUser(createdUser.id, updateData);
      expect(updatedUser.username).toBe('integration_test_user_updated');
      expect(updatedUser.status).toBe('INACTIVE');
      expect(updatedUser.id).toBe(createdUser.id); // ID should remain same

      // P-5: Delete user and verify it's gone
      await userService.deleteUser(createdUser.id);
      const deletedUser = await userService.getUserById(createdUser.id);
      expect(deletedUser).toBeNull();
    });
  });
});
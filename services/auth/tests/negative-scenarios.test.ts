/**
 * Negative Validation Scenario Tests (N-1 through N-3)
 * Validates Requirements 8.6, 8.7, 8.8
 * 
 * These tests validate the negative validation scenarios for the User CRUD API:
 * N-1: POST missing username → 400
 * N-2: POST invalid role ("CEO") → 400
 * N-3: PUT attempt to modify ID → 400
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UserController } from '../src/controllers/UserController';
import { UserService } from '../src/services/UserService';
import { InMemoryUserRepository } from '../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../src/database/InMemoryUserDatabase';
import { generateTestTokens } from './utils/test-token-generator';
import { ValidationError } from '../src/types/errors';

describe('Negative Validation Scenario Tests (N-1 through N-3)', () => {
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

  describe('N-1: POST missing username → 400', () => {
    it('should return 400 Bad Request when username is missing from POST request', async () => {
      // Arrange
      const invalidUserData = {
        // username is missing
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('username'),
            details: expect.stringContaining('required')
          })
        })
      );
    });

    it('should return 400 Bad Request when username is empty string', async () => {
      // Arrange
      const invalidUserData = {
        username: '', // empty username
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('username'),
            details: expect.stringContaining('cannot be empty')
          })
        })
      );
    });

    it('should return 400 Bad Request when username is null', async () => {
      // Arrange
      const invalidUserData = {
        username: null, // null username
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('username'),
            details: expect.stringContaining('required')
          })
        })
      );
    });

    it('should return 400 Bad Request when username is undefined', async () => {
      // Arrange
      const invalidUserData = {
        username: undefined, // undefined username
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('username'),
            details: expect.stringContaining('required')
          })
        })
      );
    });

    it('should validate username requirement at service level', async () => {
      // Arrange
      const invalidUserData = {
        // username is missing
        role: 'EMPLOYEE' as const,
        status: 'ACTIVE' as const
      };

      // Act & Assert
      await expect(
        userService.createUser(invalidUserData as any)
      ).rejects.toThrow(ValidationError);

      await expect(
        userService.createUser(invalidUserData as any)
      ).rejects.toThrow(/username.*required/i);
    });
  });

  describe('N-2: POST invalid role ("CEO") → 400', () => {
    it('should return 400 Bad Request when role is "CEO" (invalid role)', async () => {
      // Arrange
      const invalidUserData = {
        username: 'testuser_n2',
        role: 'CEO', // invalid role
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('role'),
            details: expect.stringMatching(/ADMIN|MANAGER|EMPLOYEE/)
          })
        })
      );
    });

    it('should return 400 Bad Request for various invalid roles', async () => {
      const invalidRoles = ['CEO', 'DIRECTOR', 'SUPERVISOR', 'USER', 'GUEST', 'OWNER'];

      for (const invalidRole of invalidRoles) {
        // Arrange
        const invalidUserData = {
          username: `testuser_${invalidRole.toLowerCase()}`,
          role: invalidRole,
          status: 'ACTIVE' as const
        };

        const mockRequest = {
          body: invalidUserData,
          user: { role: 'ADMIN' }
        } as any;

        const mockResponse = {
          status: vi.fn().mockReturnThis(),
          json: vi.fn()
        } as any;

        // Act
        await userController.createUser(mockRequest, mockResponse);

        // Assert
        expect(mockResponse.status).toHaveBeenCalledWith(400);
        expect(mockResponse.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringContaining('role'),
              details: expect.stringMatching(/ADMIN|MANAGER|EMPLOYEE/)
            })
          })
        );
      }
    });

    it('should return 400 Bad Request when role is missing', async () => {
      // Arrange
      const invalidUserData = {
        username: 'testuser_no_role',
        // role is missing
        status: 'ACTIVE' as const
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('role'),
            details: expect.stringContaining('required')
          })
        })
      );
    });

    it('should return 400 Bad Request when role is null or undefined', async () => {
      const invalidRoleValues = [null, undefined];

      for (const invalidRoleValue of invalidRoleValues) {
        // Arrange
        const invalidUserData = {
          username: 'testuser_null_role',
          role: invalidRoleValue,
          status: 'ACTIVE' as const
        };

        const mockRequest = {
          body: invalidUserData,
          user: { role: 'ADMIN' }
        } as any;

        const mockResponse = {
          status: vi.fn().mockReturnThis(),
          json: vi.fn()
        } as any;

        // Act
        await userController.createUser(mockRequest, mockResponse);

        // Assert
        expect(mockResponse.status).toHaveBeenCalledWith(400);
        expect(mockResponse.json).toHaveBeenCalledWith(
          expect.objectContaining({
            error: expect.objectContaining({
              code: 'VALIDATION_ERROR',
              message: expect.stringContaining('role'),
              details: expect.stringContaining('required')
            })
          })
        );
      }
    });

    it('should validate role requirement at service level', async () => {
      // Arrange
      const invalidUserData = {
        username: 'testuser_service_validation',
        role: 'INVALID_ROLE' as any,
        status: 'ACTIVE' as const
      };

      // Act & Assert
      await expect(
        userService.createUser(invalidUserData)
      ).rejects.toThrow(ValidationError);

      await expect(
        userService.createUser(invalidUserData)
      ).rejects.toThrow(/role.*invalid/i);
    });
  });

  describe('N-3: PUT attempt to modify ID → 400', () => {
    it('should return 400 Bad Request when attempting to modify user ID', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_n3',
        role: 'EMPLOYEE' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const invalidUpdateData = {
        id: 'different-id-12345', // attempting to modify ID
        username: 'testuser_n3_updated'
      };

      const mockRequest = {
        params: { id: createdUser.id },
        body: invalidUpdateData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.updateUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('immutable'),
            details: expect.stringContaining('id')
          })
        })
      );
    });

    it('should return 400 Bad Request when attempting to modify client_id', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_n3_client',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const invalidUpdateData = {
        client_id: 'different-client-id', // attempting to modify client_id
        username: 'testuser_n3_client_updated'
      };

      const mockRequest = {
        params: { id: createdUser.id },
        body: invalidUpdateData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.updateUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('immutable'),
            details: expect.stringContaining('client_id')
          })
        })
      );
    });

    it('should return 400 Bad Request when attempting to modify both ID and client_id', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_n3_both',
        role: 'ADMIN' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const invalidUpdateData = {
        id: 'different-id-67890', // attempting to modify ID
        client_id: 'different-client-id-67890', // attempting to modify client_id
        username: 'testuser_n3_both_updated'
      };

      const mockRequest = {
        params: { id: createdUser.id },
        body: invalidUpdateData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.updateUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('immutable'),
            details: expect.stringMatching(/id.*client_id|client_id.*id/)
          })
        })
      );
    });

    it('should validate immutable fields at service level', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_service_n3',
        role: 'EMPLOYEE' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      const invalidUpdateData = {
        id: 'different-service-id',
        username: 'testuser_service_n3_updated'
      };

      // Act & Assert
      await expect(
        userService.updateUser(createdUser.id, invalidUpdateData as any)
      ).rejects.toThrow(ValidationError);

      await expect(
        userService.updateUser(createdUser.id, invalidUpdateData as any)
      ).rejects.toThrow(/immutable.*field/i);
    });

    it('should allow valid updates while rejecting immutable field modifications', async () => {
      // Arrange - Create a user first
      const userData = {
        username: 'testuser_n3_valid',
        role: 'MANAGER' as const,
        status: 'ACTIVE' as const
      };
      const createdUser = await userService.createUser(userData);

      // Valid update data (no immutable fields)
      const validUpdateData = {
        username: 'testuser_n3_valid_updated',
        status: 'INACTIVE' as const
      };

      const validRequest = {
        params: { id: createdUser.id },
        body: validUpdateData,
        user: { role: 'ADMIN' }
      } as any;

      const validResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act - Valid update should succeed
      await userController.updateUser(validRequest, validResponse);

      // Assert - Valid update should return 200
      expect(validResponse.status).toHaveBeenCalledWith(200);
      expect(validResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          id: createdUser.id, // ID should remain the same
          client_id: createdUser.client_id, // client_id should remain the same
          username: 'testuser_n3_valid_updated',
          status: 'INACTIVE'
        })
      );

      // Now test invalid update with immutable field
      const invalidUpdateData = {
        id: 'different-id-after-valid-update',
        username: 'testuser_n3_valid_updated_again'
      };

      const invalidRequest = {
        params: { id: createdUser.id },
        body: invalidUpdateData,
        user: { role: 'ADMIN' }
      } as any;

      const invalidResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act - Invalid update should fail
      await userController.updateUser(invalidRequest, invalidResponse);

      // Assert - Invalid update should return 400
      expect(invalidResponse.status).toHaveBeenCalledWith(400);
      expect(invalidResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('immutable'),
            details: expect.stringContaining('id')
          })
        })
      );
    });
  });

  describe('Integration: Multiple Negative Validation Scenarios', () => {
    it('should handle multiple validation errors in a single request', async () => {
      // Arrange - Request with multiple validation errors
      const invalidUserData = {
        // username is missing (N-1)
        role: 'CEO', // invalid role (N-2)
        status: 'INVALID_STATUS' // also invalid
      };

      const mockRequest = {
        body: invalidUserData,
        user: { role: 'ADMIN' }
      } as any;

      const mockResponse = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      // Act
      await userController.createUser(mockRequest, mockResponse);

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith(
        expect.objectContaining({
          error: expect.objectContaining({
            code: 'VALIDATION_ERROR',
            message: expect.stringContaining('validation'),
            details: expect.any(String)
          })
        })
      );
    });

    it('should execute all negative scenarios (N-1, N-2, N-3) in sequence', async () => {
      // N-1: POST missing username → 400
      const n1Request = {
        body: { role: 'MANAGER', status: 'ACTIVE' },
        user: { role: 'ADMIN' }
      } as any;
      const n1Response = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      await userController.createUser(n1Request, n1Response);
      expect(n1Response.status).toHaveBeenCalledWith(400);

      // N-2: POST invalid role → 400
      const n2Request = {
        body: { username: 'testuser_n2', role: 'CEO', status: 'ACTIVE' },
        user: { role: 'ADMIN' }
      } as any;
      const n2Response = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      await userController.createUser(n2Request, n2Response);
      expect(n2Response.status).toHaveBeenCalledWith(400);

      // N-3: PUT attempt to modify ID → 400
      // First create a valid user
      const validUser = await userService.createUser({
        username: 'testuser_n3_integration',
        role: 'EMPLOYEE',
        status: 'ACTIVE'
      });

      const n3Request = {
        params: { id: validUser.id },
        body: { id: 'different-id', username: 'updated' },
        user: { role: 'ADMIN' }
      } as any;
      const n3Response = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn()
      } as any;

      await userController.updateUser(n3Request, n3Response);
      expect(n3Response.status).toHaveBeenCalledWith(400);
    });
  });
});
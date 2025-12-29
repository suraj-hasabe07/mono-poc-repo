/**
 * Unit Tests for Controller Error Handling Edge Cases
 * Requirements: 4.4, 4.5, 4.6 - Test controller error handling
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { Request, Response } from 'express';
import { UserController } from '../../src/controllers/UserController';
import { UserService } from '../../src/services/UserService';
import { ValidationError, NotFoundError, ConflictError } from '../../src/types/errors';

// Mock the UserService
vi.mock('../../src/services/UserService');

describe('UserController Error Handling', () => {
  let userController: UserController;
  let mockUserService: vi.Mocked<UserService>;
  let mockRequest: Partial<Request>;
  let mockResponse: Partial<Response>;
  let mockNext: vi.Mock;

  beforeEach(() => {
    mockUserService = vi.mocked(new UserService({} as any));
    userController = new UserController(mockUserService);
    
    mockRequest = {
      body: {},
      params: {},
      query: {},
      headers: {}
    };
    
    mockResponse = {
      status: vi.fn().mockReturnThis(),
      json: vi.fn().mockReturnThis(),
      send: vi.fn().mockReturnThis()
    };
    
    mockNext = vi.fn();
  });

  describe('createUser error handling', () => {
    it('should handle validation errors with 400 status', async () => {
      // Arrange
      const validationError = new ValidationError('Username is required');
      mockUserService.createUser.mockRejectedValue(validationError);
      mockRequest.body = { role: 'ADMIN' }; // Missing username

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Username is required',
          details: expect.any(String)
        }
      });
    });

    it('should handle conflict errors with 409 status', async () => {
      // Arrange
      const conflictError = new ConflictError('Username already exists');
      mockUserService.createUser.mockRejectedValue(conflictError);
      mockRequest.body = { username: 'existing_user', role: 'ADMIN' };

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'CONFLICT_ERROR',
          message: 'Username already exists',
          details: expect.any(String)
        }
      });
    });

    it('should handle unexpected errors with 500 status', async () => {
      // Arrange
      const unexpectedError = new Error('Database connection failed');
      mockUserService.createUser.mockRejectedValue(unexpectedError);
      mockRequest.body = { username: 'test_user', role: 'ADMIN' };

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred',
          details: 'Database connection failed'
        }
      });
    });

    it('should handle malformed JSON in request body', async () => {
      // Arrange
      mockRequest.body = 'invalid-json-string';

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid request body format',
          details: expect.stringContaining('Expected object')
        }
      });
    });
  });

  describe('getUserById error handling', () => {
    it('should handle not found errors with 404 status', async () => {
      // Arrange
      const notFoundError = new NotFoundError('User not found');
      mockUserService.getUserById.mockRejectedValue(notFoundError);
      mockRequest.params = { id: 'non-existent-id' };

      // Act
      await userController.getUserById(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'NOT_FOUND_ERROR',
          message: 'User not found',
          details: expect.any(String)
        }
      });
    });

    it('should handle invalid UUID format in path parameter', async () => {
      // Arrange
      mockRequest.params = { id: 'invalid-uuid-format' };

      // Act
      await userController.getUserById(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid user ID format',
          details: 'User ID must be a valid UUID'
        }
      });
    });

    it('should handle missing path parameter', async () => {
      // Arrange
      mockRequest.params = {}; // Missing id parameter

      // Act
      await userController.getUserById(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'User ID is required',
          details: 'Path parameter "id" is missing'
        }
      });
    });
  });

  describe('updateUser error handling', () => {
    it('should handle attempts to modify immutable fields', async () => {
      // Arrange
      const validationError = new ValidationError('Cannot modify immutable field: id');
      mockUserService.updateUser.mockRejectedValue(validationError);
      mockRequest.params = { id: 'valid-uuid' };
      mockRequest.body = { id: 'new-id', username: 'updated_user' };

      // Act
      await userController.updateUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Cannot modify immutable field: id',
          details: expect.stringContaining('immutable')
        }
      });
    });

    it('should handle empty update request body', async () => {
      // Arrange
      mockRequest.params = { id: 'valid-uuid' };
      mockRequest.body = {}; // Empty update

      // Act
      await userController.updateUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Update request body cannot be empty',
          details: 'At least one field must be provided for update'
        }
      });
    });

    it('should handle concurrent update conflicts', async () => {
      // Arrange
      const conflictError = new ConflictError('User was modified by another process');
      mockUserService.updateUser.mockRejectedValue(conflictError);
      mockRequest.params = { id: 'valid-uuid' };
      mockRequest.body = { username: 'updated_user' };

      // Act
      await userController.updateUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'CONFLICT_ERROR',
          message: 'User was modified by another process',
          details: expect.stringContaining('concurrent')
        }
      });
    });
  });

  describe('deleteUser error handling', () => {
    it('should handle deletion of non-existent user', async () => {
      // Arrange
      const notFoundError = new NotFoundError('User not found for deletion');
      mockUserService.deleteUser.mockRejectedValue(notFoundError);
      mockRequest.params = { id: 'non-existent-id' };

      // Act
      await userController.deleteUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(404);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'NOT_FOUND_ERROR',
          message: 'User not found for deletion',
          details: expect.any(String)
        }
      });
    });

    it('should handle cascade deletion constraints', async () => {
      // Arrange
      const conflictError = new ConflictError('Cannot delete user with active sessions');
      mockUserService.deleteUser.mockRejectedValue(conflictError);
      mockRequest.params = { id: 'user-with-sessions' };

      // Act
      await userController.deleteUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(409);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'CONFLICT_ERROR',
          message: 'Cannot delete user with active sessions',
          details: expect.stringContaining('cascade')
        }
      });
    });
  });

  describe('getAllUsers error handling', () => {
    it('should handle invalid pagination parameters', async () => {
      // Arrange
      mockRequest.query = { page: 'invalid', limit: 'not-a-number' };

      // Act
      await userController.getAllUsers(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Invalid pagination parameters',
          details: expect.stringContaining('page and limit must be positive integers')
        }
      });
    });

    it('should handle pagination parameters out of bounds', async () => {
      // Arrange
      mockRequest.query = { page: '0', limit: '101' }; // page < 1, limit > 100

      // Act
      await userController.getAllUsers(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Pagination parameters out of bounds',
          details: 'Page must be >= 1, limit must be between 1 and 100'
        }
      });
    });

    it('should handle database timeout errors', async () => {
      // Arrange
      const timeoutError = new Error('Database query timeout');
      timeoutError.name = 'TimeoutError';
      mockUserService.getAllUsers.mockRejectedValue(timeoutError);
      mockRequest.query = { page: '1', limit: '20' };

      // Act
      await userController.getAllUsers(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(500);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Database operation timed out',
          details: 'Database query timeout'
        }
      });
    });
  });

  describe('Content-Type validation', () => {
    it('should handle missing Content-Type header for POST requests', async () => {
      // Arrange
      mockRequest.headers = {}; // Missing Content-Type
      mockRequest.body = { username: 'test_user', role: 'ADMIN' };

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Content-Type header is required',
          details: 'Content-Type must be application/json'
        }
      });
    });

    it('should handle incorrect Content-Type header', async () => {
      // Arrange
      mockRequest.headers = { 'content-type': 'text/plain' };
      mockRequest.body = { username: 'test_user', role: 'ADMIN' };

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Unsupported Content-Type',
          details: 'Content-Type must be application/json'
        }
      });
    });
  });

  describe('Request size limits', () => {
    it('should handle oversized request payloads', async () => {
      // Arrange
      const oversizedPayload = {
        username: 'a'.repeat(1000), // Exceeds maximum length
        role: 'ADMIN',
        description: 'x'.repeat(10000) // Large field
      };
      mockRequest.body = oversizedPayload;

      // Act
      await userController.createUser(
        mockRequest as Request,
        mockResponse as Response,
        mockNext
      );

      // Assert
      expect(mockResponse.status).toHaveBeenCalledWith(400);
      expect(mockResponse.json).toHaveBeenCalledWith({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'Request payload too large',
          details: expect.stringContaining('exceeds maximum allowed size')
        }
      });
    });
  });
});
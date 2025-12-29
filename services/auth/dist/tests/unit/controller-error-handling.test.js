"use strict";
/**
 * Unit Tests for Controller Error Handling Edge Cases
 * Requirements: 4.4, 4.5, 4.6 - Test controller error handling
 */
Object.defineProperty(exports, "__esModule", { value: true });
const vitest_1 = require("vitest");
const UserController_1 = require("../../src/controllers/UserController");
const UserService_1 = require("../../src/services/UserService");
const errors_1 = require("../../src/types/errors");
// Mock the UserService
vitest_1.vi.mock('../../src/services/UserService');
(0, vitest_1.describe)('UserController Error Handling', () => {
    let userController;
    let mockUserService;
    let mockRequest;
    let mockResponse;
    let mockNext;
    (0, vitest_1.beforeEach)(() => {
        mockUserService = vitest_1.vi.mocked(new UserService_1.UserService({}));
        userController = new UserController_1.UserController(mockUserService);
        mockRequest = {
            body: {},
            params: {},
            query: {},
            headers: {}
        };
        mockResponse = {
            status: vitest_1.vi.fn().mockReturnThis(),
            json: vitest_1.vi.fn().mockReturnThis(),
            send: vitest_1.vi.fn().mockReturnThis()
        };
        mockNext = vitest_1.vi.fn();
    });
    (0, vitest_1.describe)('createUser error handling', () => {
        (0, vitest_1.it)('should handle validation errors with 400 status', async () => {
            // Arrange
            const validationError = new errors_1.ValidationError('Username is required');
            mockUserService.createUser.mockRejectedValue(validationError);
            mockRequest.body = { role: 'ADMIN' }; // Missing username
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Username is required',
                    details: vitest_1.expect.any(String)
                }
            });
        });
        (0, vitest_1.it)('should handle conflict errors with 409 status', async () => {
            // Arrange
            const conflictError = new errors_1.ConflictError('Username already exists');
            mockUserService.createUser.mockRejectedValue(conflictError);
            mockRequest.body = { username: 'existing_user', role: 'ADMIN' };
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(409);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'CONFLICT_ERROR',
                    message: 'Username already exists',
                    details: vitest_1.expect.any(String)
                }
            });
        });
        (0, vitest_1.it)('should handle unexpected errors with 500 status', async () => {
            // Arrange
            const unexpectedError = new Error('Database connection failed');
            mockUserService.createUser.mockRejectedValue(unexpectedError);
            mockRequest.body = { username: 'test_user', role: 'ADMIN' };
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(500);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'An unexpected error occurred',
                    details: 'Database connection failed'
                }
            });
        });
        (0, vitest_1.it)('should handle malformed JSON in request body', async () => {
            // Arrange
            mockRequest.body = 'invalid-json-string';
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid request body format',
                    details: vitest_1.expect.stringContaining('Expected object')
                }
            });
        });
    });
    (0, vitest_1.describe)('getUserById error handling', () => {
        (0, vitest_1.it)('should handle not found errors with 404 status', async () => {
            // Arrange
            const notFoundError = new errors_1.NotFoundError('User not found');
            mockUserService.getUserById.mockRejectedValue(notFoundError);
            mockRequest.params = { id: 'non-existent-id' };
            // Act
            await userController.getUserById(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(404);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'NOT_FOUND_ERROR',
                    message: 'User not found',
                    details: vitest_1.expect.any(String)
                }
            });
        });
        (0, vitest_1.it)('should handle invalid UUID format in path parameter', async () => {
            // Arrange
            mockRequest.params = { id: 'invalid-uuid-format' };
            // Act
            await userController.getUserById(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid user ID format',
                    details: 'User ID must be a valid UUID'
                }
            });
        });
        (0, vitest_1.it)('should handle missing path parameter', async () => {
            // Arrange
            mockRequest.params = {}; // Missing id parameter
            // Act
            await userController.getUserById(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'User ID is required',
                    details: 'Path parameter "id" is missing'
                }
            });
        });
    });
    (0, vitest_1.describe)('updateUser error handling', () => {
        (0, vitest_1.it)('should handle attempts to modify immutable fields', async () => {
            // Arrange
            const validationError = new errors_1.ValidationError('Cannot modify immutable field: id');
            mockUserService.updateUser.mockRejectedValue(validationError);
            mockRequest.params = { id: 'valid-uuid' };
            mockRequest.body = { id: 'new-id', username: 'updated_user' };
            // Act
            await userController.updateUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Cannot modify immutable field: id',
                    details: vitest_1.expect.stringContaining('immutable')
                }
            });
        });
        (0, vitest_1.it)('should handle empty update request body', async () => {
            // Arrange
            mockRequest.params = { id: 'valid-uuid' };
            mockRequest.body = {}; // Empty update
            // Act
            await userController.updateUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Update request body cannot be empty',
                    details: 'At least one field must be provided for update'
                }
            });
        });
        (0, vitest_1.it)('should handle concurrent update conflicts', async () => {
            // Arrange
            const conflictError = new errors_1.ConflictError('User was modified by another process');
            mockUserService.updateUser.mockRejectedValue(conflictError);
            mockRequest.params = { id: 'valid-uuid' };
            mockRequest.body = { username: 'updated_user' };
            // Act
            await userController.updateUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(409);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'CONFLICT_ERROR',
                    message: 'User was modified by another process',
                    details: vitest_1.expect.stringContaining('concurrent')
                }
            });
        });
    });
    (0, vitest_1.describe)('deleteUser error handling', () => {
        (0, vitest_1.it)('should handle deletion of non-existent user', async () => {
            // Arrange
            const notFoundError = new errors_1.NotFoundError('User not found for deletion');
            mockUserService.deleteUser.mockRejectedValue(notFoundError);
            mockRequest.params = { id: 'non-existent-id' };
            // Act
            await userController.deleteUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(404);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'NOT_FOUND_ERROR',
                    message: 'User not found for deletion',
                    details: vitest_1.expect.any(String)
                }
            });
        });
        (0, vitest_1.it)('should handle cascade deletion constraints', async () => {
            // Arrange
            const conflictError = new errors_1.ConflictError('Cannot delete user with active sessions');
            mockUserService.deleteUser.mockRejectedValue(conflictError);
            mockRequest.params = { id: 'user-with-sessions' };
            // Act
            await userController.deleteUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(409);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'CONFLICT_ERROR',
                    message: 'Cannot delete user with active sessions',
                    details: vitest_1.expect.stringContaining('cascade')
                }
            });
        });
    });
    (0, vitest_1.describe)('getAllUsers error handling', () => {
        (0, vitest_1.it)('should handle invalid pagination parameters', async () => {
            // Arrange
            mockRequest.query = { page: 'invalid', limit: 'not-a-number' };
            // Act
            await userController.getAllUsers(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid pagination parameters',
                    details: vitest_1.expect.stringContaining('page and limit must be positive integers')
                }
            });
        });
        (0, vitest_1.it)('should handle pagination parameters out of bounds', async () => {
            // Arrange
            mockRequest.query = { page: '0', limit: '101' }; // page < 1, limit > 100
            // Act
            await userController.getAllUsers(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Pagination parameters out of bounds',
                    details: 'Page must be >= 1, limit must be between 1 and 100'
                }
            });
        });
        (0, vitest_1.it)('should handle database timeout errors', async () => {
            // Arrange
            const timeoutError = new Error('Database query timeout');
            timeoutError.name = 'TimeoutError';
            mockUserService.getAllUsers.mockRejectedValue(timeoutError);
            mockRequest.query = { page: '1', limit: '20' };
            // Act
            await userController.getAllUsers(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(500);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'INTERNAL_SERVER_ERROR',
                    message: 'Database operation timed out',
                    details: 'Database query timeout'
                }
            });
        });
    });
    (0, vitest_1.describe)('Content-Type validation', () => {
        (0, vitest_1.it)('should handle missing Content-Type header for POST requests', async () => {
            // Arrange
            mockRequest.headers = {}; // Missing Content-Type
            mockRequest.body = { username: 'test_user', role: 'ADMIN' };
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Content-Type header is required',
                    details: 'Content-Type must be application/json'
                }
            });
        });
        (0, vitest_1.it)('should handle incorrect Content-Type header', async () => {
            // Arrange
            mockRequest.headers = { 'content-type': 'text/plain' };
            mockRequest.body = { username: 'test_user', role: 'ADMIN' };
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Unsupported Content-Type',
                    details: 'Content-Type must be application/json'
                }
            });
        });
    });
    (0, vitest_1.describe)('Request size limits', () => {
        (0, vitest_1.it)('should handle oversized request payloads', async () => {
            // Arrange
            const oversizedPayload = {
                username: 'a'.repeat(1000), // Exceeds maximum length
                role: 'ADMIN',
                description: 'x'.repeat(10000) // Large field
            };
            mockRequest.body = oversizedPayload;
            // Act
            await userController.createUser(mockRequest, mockResponse, mockNext);
            // Assert
            (0, vitest_1.expect)(mockResponse.status).toHaveBeenCalledWith(400);
            (0, vitest_1.expect)(mockResponse.json).toHaveBeenCalledWith({
                error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Request payload too large',
                    details: vitest_1.expect.stringContaining('exceeds maximum allowed size')
                }
            });
        });
    });
});
//# sourceMappingURL=controller-error-handling.test.js.map
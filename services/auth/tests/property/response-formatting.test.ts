/**
 * Property-based tests for response formatting functionality
 * Tests Properties 15, 16, and 17 for response format consistency
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { propertyTestConfig } from '../utils/property-test-config';
import { 
  validCreateUserRequestGenerator,
  validUpdateUserRequestGenerator,
  validPaginationGenerator
} from '../generators/user-generators';
import { UserService } from '../../src/services/UserService';
import { InMemoryUserRepository } from '../../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../../src/database/InMemoryUserDatabase';
import { 
  formatSuccessResponse,
  formatErrorResponse,
  formatValidationErrorResponse,
  HTTP_STATUS,
  validateResponseSchema,
  CONTENT_TYPES
} from '../../src/utils/response-formatter';
import { 
  ValidationError,
  NotFoundError,
  ConflictError,
  AuthenticationError,
  AuthorizationError
} from '../../src/types/errors';
import { CreateUserRequest, UpdateUserRequest, User } from '../../src/models/User';

describe('Response Formatting Property Tests', () => {
  let userService: UserService;
  let userRepository: InMemoryUserRepository;
  let userDatabase: InMemoryUserDatabase;

  beforeEach(() => {
    userDatabase = new InMemoryUserDatabase();
    userRepository = new InMemoryUserRepository(userDatabase);
    userService = new UserService(userRepository);
  });

  it('Property 15: Successful operations return correct status codes', () => {
    /**
     * Feature: user-crud-api, Property 15: Successful operations return correct status codes
     * For any successful user management operation, the system should return 
     * appropriate HTTP status codes (200, 201, 204)
     * Validates: Requirements 7.1
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        validUpdateUserRequestGenerator(),
        async (createData: CreateUserRequest, updateData: UpdateUserRequest) => {
          // Test CREATE operation (should return 201)
          const createdUser = await userService.createUser(createData);
          const createResponse = formatSuccessResponse(createdUser, HTTP_STATUS.CREATED);
          
          expect(createResponse.statusCode).toBe(HTTP_STATUS.CREATED);
          expect(createResponse.status).toBe('success');
          expect(createResponse.data).toEqual(createdUser);
          
          // Test READ operation (should return 200)
          const foundUser = await userService.getUserById(createdUser.id);
          const readResponse = formatSuccessResponse(foundUser, HTTP_STATUS.OK);
          
          expect(readResponse.statusCode).toBe(HTTP_STATUS.OK);
          expect(readResponse.status).toBe('success');
          expect(readResponse.data).toEqual(foundUser);
          
          // Test UPDATE operation (should return 200)
          const updatedUser = await userService.updateUser(createdUser.id, updateData);
          const updateResponse = formatSuccessResponse(updatedUser, HTTP_STATUS.OK);
          
          expect(updateResponse.statusCode).toBe(HTTP_STATUS.OK);
          expect(updateResponse.status).toBe('success');
          expect(updateResponse.data).toEqual(updatedUser);
          
          // Test DELETE operation (should return 204)
          await userService.deleteUser(createdUser.id);
          const deleteResponse = formatSuccessResponse(null, HTTP_STATUS.NO_CONTENT);
          
          expect(deleteResponse.statusCode).toBe(HTTP_STATUS.NO_CONTENT);
          expect(deleteResponse.status).toBe('success');
          expect(deleteResponse.data).toBeNull();
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 15 List Operations: GET /users returns 200 with pagination', () => {
    /**
     * Feature: user-crud-api, Property 15 List Operations
     * For any user list operation, the system should return 200 with proper pagination
     * Validates: Requirements 7.1
     */
    fc.assert(
      fc.property(
        fc.array(validCreateUserRequestGenerator(), { minLength: 0, maxLength: 10 })
          .map(requests => 
            // Ensure unique usernames
            requests.map((req, index) => ({
              ...req,
              username: `${req.username}_${index}_${Date.now()}`
            }))
          ),
        validPaginationGenerator(),
        async (userDataArray: CreateUserRequest[], pagination) => {
          // Create test users
          for (const userData of userDataArray) {
            await userService.createUser(userData);
          }
          
          // Test list operation
          const userList = await userService.getAllUsers(pagination);
          const listResponse = formatSuccessResponse(userList, HTTP_STATUS.OK);
          
          expect(listResponse.statusCode).toBe(HTTP_STATUS.OK);
          expect(listResponse.status).toBe('success');
          expect(listResponse.data).toEqual(userList);
          expect(listResponse.data.users).toBeInstanceOf(Array);
          expect(listResponse.data.pagination).toBeDefined();
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 16: Error responses follow consistent format', () => {
    /**
     * Feature: user-crud-api, Property 16: Error responses follow consistent format
     * For any error condition, the system should return consistent error response 
     * format with code, message, and details
     * Validates: Requirements 7.2
     */
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(new ValidationError('Test validation error', 'Test details')),
          fc.constant(new NotFoundError('Test not found error')),
          fc.constant(new ConflictError('Test conflict error', 'Test conflict details')),
          fc.constant(new AuthenticationError('Test auth error')),
          fc.constant(new AuthorizationError('Test authorization error'))
        ),
        (error) => {
          const errorResponse = formatErrorResponse(error);
          
          // Verify consistent error response structure
          expect(errorResponse).toHaveProperty('error');
          expect(errorResponse).toHaveProperty('status', 'error');
          expect(errorResponse).toHaveProperty('statusCode');
          
          // Verify error object structure
          expect(errorResponse.error).toHaveProperty('code');
          expect(errorResponse.error).toHaveProperty('message');
          expect(typeof errorResponse.error.code).toBe('string');
          expect(typeof errorResponse.error.message).toBe('string');
          
          // Verify status code is appropriate for error type
          expect(errorResponse.statusCode).toBeGreaterThanOrEqual(400);
          expect(errorResponse.statusCode).toBeLessThan(600);
          
          // Verify error code matches error type
          if (error instanceof ValidationError) {
            expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
            expect(errorResponse.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
          } else if (error instanceof NotFoundError) {
            expect(errorResponse.error.code).toBe('NOT_FOUND');
            expect(errorResponse.statusCode).toBe(HTTP_STATUS.NOT_FOUND);
          } else if (error instanceof ConflictError) {
            expect(errorResponse.error.code).toBe('CONFLICT');
            expect(errorResponse.statusCode).toBe(HTTP_STATUS.CONFLICT);
          } else if (error instanceof AuthenticationError) {
            expect(errorResponse.error.code).toBe('AUTHENTICATION_ERROR');
            expect(errorResponse.statusCode).toBe(HTTP_STATUS.UNAUTHORIZED);
          } else if (error instanceof AuthorizationError) {
            expect(errorResponse.error.code).toBe('AUTHORIZATION_ERROR');
            expect(errorResponse.statusCode).toBe(HTTP_STATUS.FORBIDDEN);
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 16 Validation Errors: Validation errors include field details', () => {
    /**
     * Feature: user-crud-api, Property 16 Validation Errors
     * For any validation error, the response should include detailed field information
     * Validates: Requirements 7.2
     */
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            field: fc.string({ minLength: 1, maxLength: 20 }),
            message: fc.string({ minLength: 5, maxLength: 100 }),
            value: fc.oneof(fc.string(), fc.integer(), fc.constant(null))
          }),
          { minLength: 1, maxLength: 5 }
        ),
        (validationErrors) => {
          const validationResult = {
            isValid: false,
            errors: validationErrors
          };
          
          const errorResponse = formatValidationErrorResponse(validationResult);
          
          // Verify validation error response structure
          expect(errorResponse.error.code).toBe('VALIDATION_ERROR');
          expect(errorResponse.statusCode).toBe(HTTP_STATUS.BAD_REQUEST);
          expect(errorResponse.error.details).toBeDefined();
          
          // Verify details contain field information
          validationErrors.forEach(error => {
            expect(errorResponse.error.details).toContain(error.field);
            expect(errorResponse.error.details).toContain(error.message);
          });
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 17: Data responses match OpenAPI schema', () => {
    /**
     * Feature: user-crud-api, Property 17: Data responses match OpenAPI schema
     * For any successful data response, the JSON structure should match 
     * the OpenAPI schema exactly
     * Validates: Requirements 7.3
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        async (createData: CreateUserRequest) => {
          // Create a user
          const createdUser = await userService.createUser(createData);
          
          // Verify user object matches expected schema
          const userSchemaValidation = validateResponseSchema(createdUser, [
            'id', 'username', 'role', 'client_id', 'status', 'created_at', 'updated_at'
          ]);
          
          expect(userSchemaValidation.isValid).toBe(true);
          expect(userSchemaValidation.errors).toEqual([]);
          
          // Verify field types match OpenAPI specification
          expect(typeof createdUser.id).toBe('string');
          expect(typeof createdUser.username).toBe('string');
          expect(typeof createdUser.role).toBe('string');
          expect(typeof createdUser.client_id).toBe('string');
          expect(typeof createdUser.status).toBe('string');
          expect(createdUser.created_at).toBeInstanceOf(Date);
          expect(createdUser.updated_at).toBeInstanceOf(Date);
          
          // Verify enum values are valid
          expect(['ADMIN', 'MANAGER', 'EMPLOYEE']).toContain(createdUser.role);
          expect(['ACTIVE', 'INACTIVE', 'SUSPENDED']).toContain(createdUser.status);
          
          // Verify UUID format for id
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          expect(uuidRegex.test(createdUser.id)).toBe(true);
          
          // Verify client_id format (role prefix + timestamp + random)
          const clientIdRegex = /^(ADM|MGR|EMP)-[A-Z0-9]+-[A-Z0-9]+$/;
          expect(clientIdRegex.test(createdUser.client_id)).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 17 List Response Schema: User list responses match OpenAPI schema', () => {
    /**
     * Feature: user-crud-api, Property 17 List Response Schema
     * For any user list response, the structure should match OpenAPI schema
     * Validates: Requirements 7.3
     */
    fc.assert(
      fc.property(
        fc.array(validCreateUserRequestGenerator(), { minLength: 1, maxLength: 5 })
          .map(requests => 
            // Ensure unique usernames
            requests.map((req, index) => ({
              ...req,
              username: `${req.username}_${index}_${Date.now()}`
            }))
          ),
        validPaginationGenerator(),
        async (userDataArray: CreateUserRequest[], pagination) => {
          // Create test users
          for (const userData of userDataArray) {
            await userService.createUser(userData);
          }
          
          // Get user list
          const userList = await userService.getAllUsers(pagination);
          
          // Verify list response schema
          const listSchemaValidation = validateResponseSchema(userList, [
            'users', 'pagination'
          ]);
          
          expect(listSchemaValidation.isValid).toBe(true);
          expect(listSchemaValidation.errors).toEqual([]);
          
          // Verify users array
          expect(Array.isArray(userList.users)).toBe(true);
          
          // Verify each user in the array matches schema
          userList.users.forEach(user => {
            const userValidation = validateResponseSchema(user, [
              'id', 'username', 'role', 'client_id', 'status', 'created_at', 'updated_at'
            ]);
            expect(userValidation.isValid).toBe(true);
          });
          
          // Verify pagination metadata schema
          const paginationValidation = validateResponseSchema(userList.pagination, [
            'total', 'page', 'limit', 'totalPages'
          ]);
          
          expect(paginationValidation.isValid).toBe(true);
          expect(typeof userList.pagination.total).toBe('number');
          expect(typeof userList.pagination.page).toBe('number');
          expect(typeof userList.pagination.limit).toBe('number');
          expect(typeof userList.pagination.totalPages).toBe('number');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 18: Content type support is consistent', () => {
    /**
     * Feature: user-crud-api, Property 18: Content type support is consistent
     * For any endpoint, the system should support application/json content type 
     * for all operations
     * Validates: Requirements 7.5
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        async (createData: CreateUserRequest) => {
          // Test that all response formatters produce JSON-compatible data
          const user = await userService.createUser(createData);
          
          // Test success response JSON serialization
          const successResponse = formatSuccessResponse(user);
          const successJson = JSON.stringify(successResponse);
          const parsedSuccess = JSON.parse(successJson);
          
          expect(parsedSuccess).toEqual({
            ...successResponse,
            data: {
              ...user,
              created_at: user.created_at.toISOString(),
              updated_at: user.updated_at.toISOString()
            }
          });
          
          // Test error response JSON serialization
          const error = new ValidationError('Test error', 'Test details');
          const errorResponse = formatErrorResponse(error);
          const errorJson = JSON.stringify(errorResponse);
          const parsedError = JSON.parse(errorJson);
          
          expect(parsedError).toEqual(errorResponse);
          
          // Verify content type constant
          expect(CONTENT_TYPES.JSON).toBe('application/json');
        }
      ),
      propertyTestConfig
    );
  });
});
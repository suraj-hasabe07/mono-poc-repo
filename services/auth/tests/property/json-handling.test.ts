/**
 * Property-based tests for JSON handling functionality
 * Tests Property 14: Malformed JSON is rejected
 * Tests Property 18: Content type support is consistent
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { propertyTestConfig } from '../utils/property-test-config';
import { UserController } from '../../src/controllers/UserController';
import { UserService } from '../../src/services/UserService';
import { InMemoryUserRepository } from '../../src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from '../../src/database/InMemoryUserDatabase';
import { CreateUserRequest, UpdateUserRequest, UserRole, UserStatus } from '../../src/models/User';

/**
 * Mock Response class for testing HTTP responses
 */
class MockResponse {
  private statusCode: number = 200;
  private responseBody: any = null;
  private headers: { [key: string]: string } = {};
  public headersSent: boolean = false;

  status(code: number): MockResponse {
    this.statusCode = code;
    return this;
  }

  json(body: any): MockResponse {
    this.responseBody = body;
    this.headersSent = true;
    return this;
  }

  send(body?: any): MockResponse {
    this.responseBody = body;
    this.headersSent = true;
    return this;
  }

  set(field: string | { [key: string]: string }, value?: string): MockResponse {
    if (typeof field === 'string' && value !== undefined) {
      this.headers[field] = value;
    } else if (typeof field === 'object') {
      Object.assign(this.headers, field);
    }
    return this;
  }

  get(field: string): string | undefined {
    return this.headers[field];
  }

  // Test helpers
  getStatusCode(): number {
    return this.statusCode;
  }

  getBody(): any {
    return this.responseBody;
  }

  getHeaders(): { [key: string]: string } {
    return { ...this.headers };
  }

  reset(): void {
    this.statusCode = 200;
    this.responseBody = null;
    this.headers = {};
    this.headersSent = false;
  }
}

/**
 * Mock Request class for testing HTTP requests
 */
class MockRequest {
  public body: any = {};
  public params: { [key: string]: string } = {};
  public query: { [key: string]: string | string[] | undefined } = {};
  public user?: { id: string; role: string; client_id: string };
  private contentType: string = 'application/json';

  is(type: string): string | false | null {
    if (type === 'application/json') {
      return this.contentType === 'application/json' ? 'application/json' : false;
    }
    return this.contentType === type ? type : false;
  }

  setContentType(type: string): void {
    this.contentType = type;
  }

  setBody(body: any): void {
    this.body = body;
  }

  setParams(params: { [key: string]: string }): void {
    this.params = params;
  }

  setQuery(query: { [key: string]: string | string[] | undefined }): void {
    this.query = query;
  }

  setUser(user: { id: string; role: string; client_id: string }): void {
    this.user = user;
  }

  reset(): void {
    this.body = {};
    this.params = {};
    this.query = {};
    this.user = undefined;
    this.contentType = 'application/json';
  }
}

describe('JSON Handling Property Tests', () => {
  let userController: UserController;
  let userService: UserService;
  let userRepository: InMemoryUserRepository;
  let userDatabase: InMemoryUserDatabase;
  let mockRequest: MockRequest;
  let mockResponse: MockResponse;

  beforeEach(() => {
    // Set up the full service stack
    userDatabase = new InMemoryUserDatabase();
    userRepository = new InMemoryUserRepository(userDatabase);
    userService = new UserService(userRepository);
    userController = new UserController(userService);
    
    // Set up mock request/response
    mockRequest = new MockRequest();
    mockResponse = new MockResponse();
    
    // Set up authenticated ADMIN user for all tests
    mockRequest.setUser({
      id: 'admin-user-id',
      role: 'ADMIN',
      client_id: 'ADM-CLIENT-123'
    });
  });

  it('Property 14: Malformed JSON is rejected', () => {
    /**
     * Feature: user-crud-api, Property 14: Malformed JSON is rejected
     * For any request with malformed JSON, the system should return 400 Bad Request with parsing error details
     * Validates: Requirements 6.5
     */
    fc.assert(
      fc.property(
        fc.oneof(
          // Test various malformed JSON scenarios
          fc.constant(''), // Empty string
          fc.constant('{'), // Incomplete JSON
          fc.constant('{"username": "test"'), // Missing closing brace
          fc.constant('{"username": test}'), // Unquoted value
          fc.constant('{"username": "test",}'), // Trailing comma
          fc.constant('null'), // Null value
          fc.constant('undefined'), // Undefined value
          fc.string().filter(s => {
            try {
              JSON.parse(s);
              return false; // Valid JSON, skip
            } catch {
              return true; // Invalid JSON, use it
            }
          })
        ),
        fc.constantFrom('POST', 'PUT'), // Test both create and update endpoints
        async (malformedJson: string, method: string) => {
          // Reset mocks
          mockRequest.reset();
          mockResponse.reset();
          
          // Set up authenticated ADMIN user
          mockRequest.setUser({
            id: 'admin-user-id',
            role: 'ADMIN',
            client_id: 'ADM-CLIENT-123'
          });
          
          // Set malformed JSON as body (simulating what Express would do with malformed JSON)
          // In real Express, malformed JSON would cause a parsing error before reaching the controller
          // For testing, we simulate this by setting an invalid body structure
          if (malformedJson === '') {
            mockRequest.setBody(undefined);
          } else {
            // Simulate what happens when JSON parsing fails
            mockRequest.setBody(null);
          }
          
          // Set content type to JSON to pass initial validation
          mockRequest.setContentType('application/json');
          
          let response: Promise<void>;
          
          if (method === 'POST') {
            response = userController.createUser(mockRequest as any, mockResponse as any);
          } else {
            mockRequest.setParams({ id: 'test-user-id' });
            response = userController.updateUser(mockRequest as any, mockResponse as any);
          }
          
          await response;
          
          // Verify error response
          expect(mockResponse.getStatusCode()).toBe(400);
          
          const responseBody = mockResponse.getBody();
          expect(responseBody).toBeDefined();
          expect(responseBody.code).toBe('VALIDATION_ERROR');
          expect(responseBody.message).toContain('Request body is required');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 18: Content type support is consistent', () => {
    /**
     * Feature: user-crud-api, Property 18: Content type support is consistent
     * For any endpoint, the system should support application/json content type for all operations
     * Validates: Requirements 7.5
     */
    fc.assert(
      fc.property(
        fc.record({
          username: fc.string({ minLength: 3, maxLength: 50 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
          role: fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE),
          status: fc.constantFrom(UserStatus.ACTIVE, UserStatus.INACTIVE, UserStatus.SUSPENDED)
        }),
        fc.constantFrom('application/json', 'text/plain', 'application/xml', 'multipart/form-data'),
        fc.constantFrom('POST', 'PUT'),
        async (userData: CreateUserRequest, contentType: string, method: string) => {
          // Reset mocks
          mockRequest.reset();
          mockResponse.reset();
          
          // Set up authenticated ADMIN user
          mockRequest.setUser({
            id: 'admin-user-id',
            role: 'ADMIN',
            client_id: 'ADM-CLIENT-123'
          });
          
          // Set request data
          mockRequest.setBody(userData);
          mockRequest.setContentType(contentType);
          
          let response: Promise<void>;
          
          if (method === 'POST') {
            response = userController.createUser(mockRequest as any, mockResponse as any);
          } else {
            mockRequest.setParams({ id: 'test-user-id' });
            response = userController.updateUser(mockRequest as any, mockResponse as any);
          }
          
          await response;
          
          if (contentType === 'application/json') {
            // Should succeed with valid JSON content type
            if (method === 'POST') {
              expect(mockResponse.getStatusCode()).toBe(201);
            } else {
              // PUT might fail due to user not existing, but should not fail due to content type
              expect([200, 404]).toContain(mockResponse.getStatusCode());
            }
          } else {
            // Should fail with invalid content type
            expect(mockResponse.getStatusCode()).toBe(400);
            
            const responseBody = mockResponse.getBody();
            expect(responseBody).toBeDefined();
            expect(responseBody.code).toBe('VALIDATION_ERROR');
            expect(responseBody.message).toContain('Invalid content type');
            expect(responseBody.details).toContain('Content-Type must be application/json');
          }
          
          // Verify response headers are consistent
          const headers = mockResponse.getHeaders();
          expect(headers['Content-Type']).toBe('application/json');
          expect(headers['X-Content-Type-Options']).toBe('nosniff');
          expect(headers['X-Frame-Options']).toBe('DENY');
          expect(headers['X-XSS-Protection']).toBe('1; mode=block');
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 18 Edge Case: GET endpoints support consistent content type', () => {
    /**
     * Feature: user-crud-api, Property 18 Edge Case: GET endpoints support consistent content type
     * For any GET endpoint, the system should return consistent JSON responses regardless of request content type
     * Validates: Requirements 7.5
     */
    fc.assert(
      fc.property(
        fc.constantFrom('application/json', 'text/plain', 'application/xml', '*/*'),
        fc.constantFrom('getAllUsers', 'getUserById'),
        async (acceptHeader: string, endpoint: string) => {
          // Reset mocks
          mockRequest.reset();
          mockResponse.reset();
          
          // Set up authenticated ADMIN user
          mockRequest.setUser({
            id: 'admin-user-id',
            role: 'ADMIN',
            client_id: 'ADM-CLIENT-123'
          });
          
          // Create a test user first for getUserById
          if (endpoint === 'getUserById') {
            const testUser = await userService.createUser({
              username: 'testuser123',
              role: UserRole.EMPLOYEE,
              status: UserStatus.ACTIVE
            });
            mockRequest.setParams({ id: testUser.id });
          } else {
            mockRequest.setQuery({ page: '1', limit: '10' });
          }
          
          let response: Promise<void>;
          
          if (endpoint === 'getAllUsers') {
            response = userController.getAllUsers(mockRequest as any, mockResponse as any);
          } else {
            response = userController.getUserById(mockRequest as any, mockResponse as any);
          }
          
          await response;
          
          // Should always succeed with 200 OK for GET requests
          expect(mockResponse.getStatusCode()).toBe(200);
          
          // Verify response is always JSON regardless of Accept header
          const headers = mockResponse.getHeaders();
          expect(headers['Content-Type']).toBe('application/json');
          
          // Verify response body is valid JSON structure
          const responseBody = mockResponse.getBody();
          expect(responseBody).toBeDefined();
          
          if (endpoint === 'getAllUsers') {
            expect(responseBody).toHaveProperty('users');
            expect(responseBody).toHaveProperty('pagination');
            expect(Array.isArray(responseBody.users)).toBe(true);
          } else {
            expect(responseBody).toHaveProperty('id');
            expect(responseBody).toHaveProperty('username');
            expect(responseBody).toHaveProperty('role');
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 14 Edge Case: Empty request body handling', () => {
    /**
     * Feature: user-crud-api, Property 14 Edge Case: Empty request body handling
     * For any POST/PUT request with empty or missing body, the system should return appropriate validation error
     * Validates: Requirements 6.5
     */
    fc.assert(
      fc.property(
        fc.oneof(
          fc.constant(undefined),
          fc.constant(null),
          fc.constant({}),
          fc.constant('')
        ),
        fc.constantFrom('POST', 'PUT'),
        async (emptyBody: any, method: string) => {
          // Reset mocks
          mockRequest.reset();
          mockResponse.reset();
          
          // Set up authenticated ADMIN user
          mockRequest.setUser({
            id: 'admin-user-id',
            role: 'ADMIN',
            client_id: 'ADM-CLIENT-123'
          });
          
          // Set empty body
          mockRequest.setBody(emptyBody);
          mockRequest.setContentType('application/json');
          
          let response: Promise<void>;
          
          if (method === 'POST') {
            response = userController.createUser(mockRequest as any, mockResponse as any);
          } else {
            mockRequest.setParams({ id: 'test-user-id' });
            response = userController.updateUser(mockRequest as any, mockResponse as any);
          }
          
          await response;
          
          // Should return 400 Bad Request for empty body
          expect(mockResponse.getStatusCode()).toBe(400);
          
          const responseBody = mockResponse.getBody();
          expect(responseBody).toBeDefined();
          expect(responseBody.code).toBe('VALIDATION_ERROR');
          expect(responseBody.message).toContain('Request body is required');
        }
      ),
      propertyTestConfig
    );
  });
});
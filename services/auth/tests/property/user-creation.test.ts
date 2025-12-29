/**
 * Property-based tests for user creation functionality
 * Tests Property 1: User creation generates required fields
 */

import { describe, it, expect, beforeEach } from 'vitest';
import fc from 'fast-check';
import { propertyTestConfig } from '../utils/property-test-config';
import { validCreateUserRequestGenerator } from '../generators/user-generators';
import { CreateUserRequest, User, UserRole, UserStatus } from '../../src/models/User';

// Mock user service for testing - will be replaced with actual implementation
class MockUserService {
  private users: Map<string, User> = new Map();
  private usernameIndex: Set<string> = new Set();

  async createUser(userData: CreateUserRequest): Promise<User> {
    // Check for duplicate username
    if (this.usernameIndex.has(userData.username)) {
      throw new Error('Username already exists');
    }

    // Generate required fields
    const user: User = {
      id: this.generateId(),
      username: userData.username,
      role: userData.role,
      client_id: this.generateClientId(userData.role),
      status: userData.status || UserStatus.ACTIVE,
      created_at: new Date(),
      updated_at: new Date()
    };

    // Store user
    this.users.set(user.id, user);
    this.usernameIndex.add(user.username);

    return user;
  }

  private generateId(): string {
    // Simple UUID v4 mock - in real implementation would use crypto.randomUUID()
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  private generateClientId(role: UserRole): string {
    // Business logic for client_id assignment based on role
    const prefix = {
      [UserRole.ADMIN]: 'ADM',
      [UserRole.MANAGER]: 'MGR', 
      [UserRole.EMPLOYEE]: 'EMP'
    }[role];
    
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2, 8);
    
    return `${prefix}-${timestamp}-${random}`.toUpperCase();
  }

  // Helper method to clear state between tests
  clear(): void {
    this.users.clear();
    this.usernameIndex.clear();
  }
}

describe('User Creation Property Tests', () => {
  let userService: MockUserService;

  beforeEach(() => {
    userService = new MockUserService();
  });

  it('Property 1: User creation generates required fields', () => {
    /**
     * Feature: user-crud-api, Property 1: User creation generates required fields
     * For any valid user creation request, the system should create a user 
     * with auto-generated id and client_id assigned according to business rules
     * Validates: Requirements 2.1, 2.2
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        async (userData: CreateUserRequest) => {
          // Clear state for each test iteration
          userService.clear();
          
          // Create user
          const result = await userService.createUser(userData);
          
          // Verify required fields are generated
          expect(result.id).toBeDefined();
          expect(typeof result.id).toBe('string');
          expect(result.id.length).toBeGreaterThan(0);
          
          // Verify client_id is generated and follows business rules
          expect(result.client_id).toBeDefined();
          expect(typeof result.client_id).toBe('string');
          expect(result.client_id.length).toBeGreaterThan(0);
          
          // Verify client_id format based on role
          const expectedPrefix = {
            [UserRole.ADMIN]: 'ADM',
            [UserRole.MANAGER]: 'MGR',
            [UserRole.EMPLOYEE]: 'EMP'
          }[result.role];
          expect(result.client_id).toMatch(new RegExp(`^${expectedPrefix}-`));
          
          // Verify input data is preserved
          expect(result.username).toBe(userData.username);
          expect(result.role).toBe(userData.role);
          expect(result.status).toBe(userData.status || UserStatus.ACTIVE);
          
          // Verify timestamps are generated
          expect(result.created_at).toBeInstanceOf(Date);
          expect(result.updated_at).toBeInstanceOf(Date);
          expect(result.created_at.getTime()).toBeLessThanOrEqual(Date.now());
          expect(result.updated_at.getTime()).toBeLessThanOrEqual(Date.now());
          
          // Verify ID format (should be UUID-like)
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          expect(uuidRegex.test(result.id)).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 1 Edge Case: Default status assignment', () => {
    /**
     * Feature: user-crud-api, Property 1 Edge Case: Default status assignment
     * When status is not provided in CreateUserRequest, it should default to ACTIVE
     * Validates: Requirements 2.1, 2.2
     */
    fc.assert(
      fc.property(
        fc.record({
          username: validCreateUserRequestGenerator().map(req => req.username),
          role: validCreateUserRequestGenerator().map(req => req.role)
          // Intentionally omit status to test default behavior
        }),
        async (userData: CreateUserRequest) => {
          // Clear state for each test iteration
          userService.clear();
          
          // Create user without status
          const result = await userService.createUser(userData);
          
          // Verify status defaults to ACTIVE
          expect(result.status).toBe(UserStatus.ACTIVE);
        }
      ),
      propertyTestConfig
    );
  });

  it('Property 1 Uniqueness: Generated IDs are unique', () => {
    /**
     * Feature: user-crud-api, Property 1 Uniqueness: Generated IDs are unique
     * For multiple user creation requests, each should get a unique ID
     * Validates: Requirements 2.1, 2.2
     */
    fc.assert(
      fc.property(
        fc.array(validCreateUserRequestGenerator(), { minLength: 2, maxLength: 10 })
          .map(requests => 
            // Ensure unique usernames to avoid conflicts
            requests.map((req, index) => ({
              ...req,
              username: `${req.username}_${index}`
            }))
          ),
        async (userDataArray: CreateUserRequest[]) => {
          // Clear state for each test iteration
          userService.clear();
          
          // Create all users
          const results = await Promise.all(
            userDataArray.map(userData => userService.createUser(userData))
          );
          
          // Verify all IDs are unique
          const ids = results.map(user => user.id);
          const uniqueIds = new Set(ids);
          expect(uniqueIds.size).toBe(ids.length);
          
          // Verify all client_ids are unique
          const clientIds = results.map(user => user.client_id);
          const uniqueClientIds = new Set(clientIds);
          expect(uniqueClientIds.size).toBe(clientIds.length);
        }
      ),
      propertyTestConfig
    );
  });
});
// PoC-1 Validation: Auth Service - User CRUD API and comprehensive QA scenarios
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { B2B2CSDK } from '@b2b2c/sdk';
import { User } from '@b2b2c/types';

describe('PoC-1: Auth Service Validation', () => {
  let sdk: B2B2CSDK;
  let testUser: User;
  let authToken: string;

  beforeAll(async () => {
    sdk = new B2B2CSDK({
      baseURL: 'http://localhost:3001',
      timeout: 10000
    });
  });

  describe('User Registration and Authentication', () => {
    it('should register a new user', async () => {
      const userData = {
        email: 'test@example.com',
        name: 'Test User',
        password: 'SecurePassword123!'
      };

      testUser = await sdk.register(userData);
      
      expect(testUser).toBeDefined();
      expect(testUser.email).toBe(userData.email);
      expect(testUser.name).toBe(userData.name);
      expect(testUser.id).toBeDefined();
    });

    it('should login with valid credentials', async () => {
      const loginResult = await sdk.login('test@example.com', 'SecurePassword123!');
      
      expect(loginResult).toBeDefined();
      expect(loginResult.token).toBeDefined();
      expect(loginResult.userId).toBe(testUser.id);
      
      authToken = loginResult.token;
    });

    it('should reject login with invalid credentials', async () => {
      await expect(
        sdk.login('test@example.com', 'WrongPassword')
      ).rejects.toThrow();
    });
  });

  describe('User CRUD Operations', () => {
    it('should get user by ID', async () => {
      const user = await sdk.getUser(testUser.id);
      
      expect(user).toBeDefined();
      expect(user.id).toBe(testUser.id);
      expect(user.email).toBe(testUser.email);
    });

    it('should update user information', async () => {
      const updateData = {
        name: 'Updated Test User'
      };

      const updatedUser = await sdk.updateUser(testUser.id, updateData);
      
      expect(updatedUser.name).toBe(updateData.name);
      expect(updatedUser.id).toBe(testUser.id);
    });

    it('should list users with pagination', async () => {
      const usersResponse = await sdk.getUsers(1, 10);
      
      expect(usersResponse).toBeDefined();
      expect(usersResponse.data).toBeInstanceOf(Array);
      expect(usersResponse.pagination).toBeDefined();
      expect(usersResponse.pagination.page).toBe(1);
      expect(usersResponse.pagination.limit).toBe(10);
    });

    it('should delete user', async () => {
      await sdk.deleteUser(testUser.id);
      
      // Verify user is deleted
      await expect(
        sdk.getUser(testUser.id)
      ).rejects.toThrow();
    });
  });

  describe('Security and Validation', () => {
    it('should require authentication for protected endpoints', async () => {
      const unauthenticatedSDK = new B2B2CSDK({
        baseURL: 'http://localhost:3001'
      });

      await expect(
        unauthenticatedSDK.getUsers()
      ).rejects.toThrow();
    });

    it('should validate email format', async () => {
      const invalidUserData = {
        email: 'invalid-email',
        name: 'Test User',
        password: 'SecurePassword123!'
      };

      await expect(
        sdk.register(invalidUserData)
      ).rejects.toThrow();
    });

    it('should enforce password complexity', async () => {
      const weakPasswordData = {
        email: 'weak@example.com',
        name: 'Test User',
        password: '123'
      };

      await expect(
        sdk.register(weakPasswordData)
      ).rejects.toThrow();
    });
  });

  afterAll(async () => {
    // Cleanup any remaining test data
    try {
      await sdk.logout();
    } catch (error) {
      // Ignore logout errors in cleanup
    }
  });
});
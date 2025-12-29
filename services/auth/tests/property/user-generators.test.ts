/**
 * Property-based test for user generators
 * Validates that our generators produce valid data for testing
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { 
  validUsernameGenerator, 
  invalidUsernameGenerator,
  validCreateUserRequestGenerator,
  invalidCreateUserRequestGenerator,
  validPaginationGenerator,
  validUuidGenerator
} from '../generators/user-generators';
import { propertyTestConfig } from '../utils/property-test-config';
import { UserRole, UserStatus } from '../../src/models/User';

describe('User Generators Property Tests', () => {
  it('should generate valid usernames that match requirements', () => {
    /**
     * Feature: user-crud-api, Generator Test: Valid username generation
     * For any generated valid username, it should meet the specification requirements
     */
    fc.assert(
      fc.property(
        validUsernameGenerator(),
        (username) => {
          // Username should be 3-50 characters
          expect(username.length).toBeGreaterThanOrEqual(3);
          expect(username.length).toBeLessThanOrEqual(50);
          
          // Username should only contain alphanumeric characters and underscores
          expect(/^[a-zA-Z0-9_]+$/.test(username)).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });

  it('should generate invalid usernames for negative testing', () => {
    /**
     * Feature: user-crud-api, Generator Test: Invalid username generation
     * For any generated invalid username, it should fail validation requirements
     */
    fc.assert(
      fc.property(
        invalidUsernameGenerator(),
        (username) => {
          // Invalid username should fail at least one validation rule
          const isValidLength = username.length >= 3 && username.length <= 50;
          const isValidFormat = /^[a-zA-Z0-9_]+$/.test(username);
          
          // At least one validation should fail
          expect(isValidLength && isValidFormat).toBe(false);
        }
      ),
      propertyTestConfig
    );
  });

  it('should generate valid CreateUserRequest objects', () => {
    /**
     * Feature: user-crud-api, Generator Test: Valid CreateUserRequest generation
     * For any generated valid CreateUserRequest, it should have all required fields
     */
    fc.assert(
      fc.property(
        validCreateUserRequestGenerator(),
        (request) => {
          // Required fields should be present
          expect(request.username).toBeDefined();
          expect(request.role).toBeDefined();
          
          // Username should be valid
          expect(request.username.length).toBeGreaterThanOrEqual(3);
          expect(request.username.length).toBeLessThanOrEqual(50);
          expect(/^[a-zA-Z0-9_]+$/.test(request.username)).toBe(true);
          
          // Role should be valid
          expect(Object.values(UserRole)).toContain(request.role);
          
          // Status should be valid if present
          if (request.status !== undefined) {
            expect(Object.values(UserStatus)).toContain(request.status);
          }
        }
      ),
      propertyTestConfig
    );
  });

  it('should generate valid pagination parameters', () => {
    /**
     * Feature: user-crud-api, Generator Test: Valid pagination generation
     * For any generated valid pagination parameters, they should meet API requirements
     */
    fc.assert(
      fc.property(
        validPaginationGenerator(),
        (pagination) => {
          // Page should be at least 1
          expect(pagination.page).toBeGreaterThanOrEqual(1);
          
          // Limit should be between 1 and 100
          expect(pagination.limit).toBeGreaterThanOrEqual(1);
          expect(pagination.limit).toBeLessThanOrEqual(100);
        }
      ),
      propertyTestConfig
    );
  });

  it('should generate valid UUID strings', () => {
    /**
     * Feature: user-crud-api, Generator Test: Valid UUID generation
     * For any generated UUID, it should match the UUID v4 format
     */
    fc.assert(
      fc.property(
        validUuidGenerator(),
        (uuid) => {
          // UUID should match the standard format
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          expect(uuidRegex.test(uuid)).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });

  it('should generate invalid CreateUserRequest objects for negative testing', () => {
    /**
     * Feature: user-crud-api, Generator Test: Invalid CreateUserRequest generation
     * For any generated invalid CreateUserRequest, it should fail validation
     */
    fc.assert(
      fc.property(
        invalidCreateUserRequestGenerator(),
        (request) => {
          // At least one validation should fail
          let hasValidationError = false;
          
          // Check if request is null/undefined
          if (request === null || request === undefined) {
            hasValidationError = true;
          }
          // Check if username is missing or invalid
          else if (!request.username || 
                   request.username.length < 3 || 
                   request.username.length > 50 || 
                   !/^[a-zA-Z0-9_]+$/.test(request.username)) {
            hasValidationError = true;
          }
          // Check if role is missing or invalid
          else if (!request.role || !Object.values(UserRole).includes(request.role)) {
            hasValidationError = true;
          }
          // Check if status is invalid (when present)
          else if (request.status !== undefined && !Object.values(UserStatus).includes(request.status)) {
            hasValidationError = true;
          }
          
          expect(hasValidationError).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });
});
/**
 * Property-based testing generators for User CRUD API
 * Smart generators that constrain to valid input spaces
 */

import fc from 'fast-check';
import { UserRole, UserStatus, CreateUserRequest, UpdateUserRequest, PaginationParams } from '../../src/models/User';

/**
 * Generate valid usernames (3-50 chars, alphanumeric + underscore)
 */
export const validUsernameGenerator = (): fc.Arbitrary<string> =>
  fc.stringOf(
    fc.oneof(
      fc.char().filter((c: string) => /[a-zA-Z0-9_]/.test(c)),
      fc.constantFrom('a', 'b', 'c', '1', '2', '3', '_')
    ),
    { minLength: 3, maxLength: 50 }
  ).filter((s: string) => s.length >= 3 && /^[a-zA-Z0-9_]+$/.test(s));

/**
 * Generate invalid usernames for negative testing
 */
export const invalidUsernameGenerator = (): fc.Arbitrary<string> =>
  fc.oneof(
    fc.constant(''), // Empty string
    fc.string({ minLength: 1, maxLength: 2 }), // Too short
    fc.string({ minLength: 51, maxLength: 100 }), // Too long
    fc.stringOf(fc.char().filter((c: string) => !/[a-zA-Z0-9_]/.test(c)), { minLength: 3, maxLength: 10 }), // Invalid characters
    fc.constantFrom('ab', 'x', '12', 'user@name', 'user-name', 'user name', 'user.name')
  );

/**
 * Generate valid user roles
 */
export const validRoleGenerator = (): fc.Arbitrary<UserRole> =>
  fc.constantFrom(UserRole.ADMIN, UserRole.MANAGER, UserRole.EMPLOYEE);

/**
 * Generate invalid user roles for negative testing
 */
export const invalidRoleGenerator = (): fc.Arbitrary<string> =>
  fc.constantFrom('CEO', 'DEVELOPER', 'USER', 'GUEST', 'INVALID', '', 'admin', 'manager');

/**
 * Generate valid user statuses
 */
export const validStatusGenerator = (): fc.Arbitrary<UserStatus> =>
  fc.constantFrom(UserStatus.ACTIVE, UserStatus.INACTIVE, UserStatus.SUSPENDED);

/**
 * Generate invalid user statuses for negative testing
 */
export const invalidStatusGenerator = (): fc.Arbitrary<string> =>
  fc.constantFrom('ENABLED', 'DISABLED', 'PENDING', 'DELETED', '', 'active', 'inactive');

/**
 * Generate valid CreateUserRequest objects
 */
export const validCreateUserRequestGenerator = (): fc.Arbitrary<CreateUserRequest> =>
  fc.record({
    username: validUsernameGenerator(),
    role: validRoleGenerator(),
    status: fc.option(validStatusGenerator(), { nil: undefined })
  });

/**
 * Generate invalid CreateUserRequest objects for negative testing
 */
export const invalidCreateUserRequestGenerator = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Missing username
    fc.record({
      role: validRoleGenerator(),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Invalid username
    fc.record({
      username: invalidUsernameGenerator(),
      role: validRoleGenerator(),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Missing role
    fc.record({
      username: validUsernameGenerator(),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Invalid role
    fc.record({
      username: validUsernameGenerator(),
      role: invalidRoleGenerator(),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Invalid status
    fc.record({
      username: validUsernameGenerator(),
      role: validRoleGenerator(),
      status: invalidStatusGenerator()
    }),
    // Empty object
    fc.constant({}),
    // Null/undefined
    fc.constantFrom(null, undefined)
  );

/**
 * Generate valid UpdateUserRequest objects
 */
export const validUpdateUserRequestGenerator = (): fc.Arbitrary<UpdateUserRequest> =>
  fc.record({
    username: fc.option(validUsernameGenerator(), { nil: undefined }),
    role: fc.option(validRoleGenerator(), { nil: undefined }),
    status: fc.option(validStatusGenerator(), { nil: undefined })
  }).filter((req: UpdateUserRequest) => 
    // At least one field should be present for a valid update
    req.username !== undefined || req.role !== undefined || req.status !== undefined
  );

/**
 * Generate invalid UpdateUserRequest objects for negative testing
 */
export const invalidUpdateUserRequestGenerator = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Invalid username
    fc.record({
      username: invalidUsernameGenerator(),
      role: fc.option(validRoleGenerator(), { nil: undefined }),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Invalid role
    fc.record({
      username: fc.option(validUsernameGenerator(), { nil: undefined }),
      role: invalidRoleGenerator(),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Invalid status
    fc.record({
      username: fc.option(validUsernameGenerator(), { nil: undefined }),
      role: fc.option(validRoleGenerator(), { nil: undefined }),
      status: invalidStatusGenerator()
    }),
    // Attempt to modify immutable fields
    fc.record({
      id: fc.uuid(),
      client_id: fc.string(),
      username: fc.option(validUsernameGenerator(), { nil: undefined }),
      role: fc.option(validRoleGenerator(), { nil: undefined }),
      status: fc.option(validStatusGenerator(), { nil: undefined })
    }),
    // Empty object (no fields to update)
    fc.constant({}),
    // Null/undefined
    fc.constantFrom(null, undefined)
  );

/**
 * Generate valid pagination parameters
 */
export const validPaginationGenerator = (): fc.Arbitrary<PaginationParams> =>
  fc.record({
    page: fc.integer({ min: 1, max: 1000 }),
    limit: fc.integer({ min: 1, max: 100 })
  });

/**
 * Generate invalid pagination parameters for negative testing
 */
export const invalidPaginationGenerator = (): fc.Arbitrary<any> =>
  fc.oneof(
    // Invalid page (zero or negative)
    fc.record({
      page: fc.integer({ max: 0 }),
      limit: fc.integer({ min: 1, max: 100 })
    }),
    // Invalid limit (zero, negative, or too large)
    fc.record({
      page: fc.integer({ min: 1, max: 1000 }),
      limit: fc.oneof(
        fc.integer({ max: 0 }),
        fc.integer({ min: 101, max: 1000 })
      )
    }),
    // Non-integer values
    fc.record({
      page: fc.oneof(fc.float(), fc.string(), fc.constant(null)),
      limit: fc.oneof(fc.float(), fc.string(), fc.constant(null))
    })
  );

/**
 * Generate valid UUID strings
 */
export const validUuidGenerator = (): fc.Arbitrary<string> =>
  fc.uuid();

/**
 * Generate invalid UUID strings for negative testing
 */
export const invalidUuidGenerator = (): fc.Arbitrary<string> =>
  fc.oneof(
    fc.constant(''),
    fc.constant('invalid-uuid'),
    fc.constant('123'),
    fc.constant('not-a-uuid-at-all'),
    fc.string({ minLength: 1, maxLength: 20 }).filter((s: string) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s))
  );
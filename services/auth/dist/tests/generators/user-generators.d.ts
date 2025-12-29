/**
 * Property-based testing generators for User CRUD API
 * Smart generators that constrain to valid input spaces
 */
import fc from 'fast-check';
import { UserRole, UserStatus, CreateUserRequest, UpdateUserRequest, PaginationParams } from '../../src/models/User';
/**
 * Generate valid usernames (3-50 chars, alphanumeric + underscore)
 */
export declare const validUsernameGenerator: () => fc.Arbitrary<string>;
/**
 * Generate invalid usernames for negative testing
 */
export declare const invalidUsernameGenerator: () => fc.Arbitrary<string>;
/**
 * Generate valid user roles
 */
export declare const validRoleGenerator: () => fc.Arbitrary<UserRole>;
/**
 * Generate invalid user roles for negative testing
 */
export declare const invalidRoleGenerator: () => fc.Arbitrary<string>;
/**
 * Generate valid user statuses
 */
export declare const validStatusGenerator: () => fc.Arbitrary<UserStatus>;
/**
 * Generate invalid user statuses for negative testing
 */
export declare const invalidStatusGenerator: () => fc.Arbitrary<string>;
/**
 * Generate valid CreateUserRequest objects
 */
export declare const validCreateUserRequestGenerator: () => fc.Arbitrary<CreateUserRequest>;
/**
 * Generate invalid CreateUserRequest objects for negative testing
 */
export declare const invalidCreateUserRequestGenerator: () => fc.Arbitrary<any>;
/**
 * Generate valid UpdateUserRequest objects
 */
export declare const validUpdateUserRequestGenerator: () => fc.Arbitrary<UpdateUserRequest>;
/**
 * Generate invalid UpdateUserRequest objects for negative testing
 */
export declare const invalidUpdateUserRequestGenerator: () => fc.Arbitrary<any>;
/**
 * Generate valid pagination parameters
 */
export declare const validPaginationGenerator: () => fc.Arbitrary<PaginationParams>;
/**
 * Generate invalid pagination parameters for negative testing
 */
export declare const invalidPaginationGenerator: () => fc.Arbitrary<any>;
/**
 * Generate valid UUID strings
 */
export declare const validUuidGenerator: () => fc.Arbitrary<string>;
/**
 * Generate invalid UUID strings for negative testing
 */
export declare const invalidUuidGenerator: () => fc.Arbitrary<string>;
//# sourceMappingURL=user-generators.d.ts.map
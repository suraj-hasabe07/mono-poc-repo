"use strict";
/**
 * Property-based testing generators for User CRUD API
 * Smart generators that constrain to valid input spaces
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.invalidUuidGenerator = exports.validUuidGenerator = exports.invalidPaginationGenerator = exports.validPaginationGenerator = exports.invalidUpdateUserRequestGenerator = exports.validUpdateUserRequestGenerator = exports.invalidCreateUserRequestGenerator = exports.validCreateUserRequestGenerator = exports.invalidStatusGenerator = exports.validStatusGenerator = exports.invalidRoleGenerator = exports.validRoleGenerator = exports.invalidUsernameGenerator = exports.validUsernameGenerator = void 0;
const fast_check_1 = __importDefault(require("fast-check"));
const User_1 = require("../../src/models/User");
/**
 * Generate valid usernames (3-50 chars, alphanumeric + underscore)
 */
const validUsernameGenerator = () => fast_check_1.default.stringOf(fast_check_1.default.oneof(fast_check_1.default.char().filter((c) => /[a-zA-Z0-9_]/.test(c)), fast_check_1.default.constantFrom('a', 'b', 'c', '1', '2', '3', '_')), { minLength: 3, maxLength: 50 }).filter((s) => s.length >= 3 && /^[a-zA-Z0-9_]+$/.test(s));
exports.validUsernameGenerator = validUsernameGenerator;
/**
 * Generate invalid usernames for negative testing
 */
const invalidUsernameGenerator = () => fast_check_1.default.oneof(fast_check_1.default.constant(''), // Empty string
fast_check_1.default.string({ minLength: 1, maxLength: 2 }), // Too short
fast_check_1.default.string({ minLength: 51, maxLength: 100 }), // Too long
fast_check_1.default.stringOf(fast_check_1.default.char().filter((c) => !/[a-zA-Z0-9_]/.test(c)), { minLength: 3, maxLength: 10 }), // Invalid characters
fast_check_1.default.constantFrom('ab', 'x', '12', 'user@name', 'user-name', 'user name', 'user.name'));
exports.invalidUsernameGenerator = invalidUsernameGenerator;
/**
 * Generate valid user roles
 */
const validRoleGenerator = () => fast_check_1.default.constantFrom(User_1.UserRole.ADMIN, User_1.UserRole.MANAGER, User_1.UserRole.EMPLOYEE);
exports.validRoleGenerator = validRoleGenerator;
/**
 * Generate invalid user roles for negative testing
 */
const invalidRoleGenerator = () => fast_check_1.default.constantFrom('CEO', 'DEVELOPER', 'USER', 'GUEST', 'INVALID', '', 'admin', 'manager');
exports.invalidRoleGenerator = invalidRoleGenerator;
/**
 * Generate valid user statuses
 */
const validStatusGenerator = () => fast_check_1.default.constantFrom(User_1.UserStatus.ACTIVE, User_1.UserStatus.INACTIVE, User_1.UserStatus.SUSPENDED);
exports.validStatusGenerator = validStatusGenerator;
/**
 * Generate invalid user statuses for negative testing
 */
const invalidStatusGenerator = () => fast_check_1.default.constantFrom('ENABLED', 'DISABLED', 'PENDING', 'DELETED', '', 'active', 'inactive');
exports.invalidStatusGenerator = invalidStatusGenerator;
/**
 * Generate valid CreateUserRequest objects
 */
const validCreateUserRequestGenerator = () => fast_check_1.default.record({
    username: (0, exports.validUsernameGenerator)(),
    role: (0, exports.validRoleGenerator)(),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
});
exports.validCreateUserRequestGenerator = validCreateUserRequestGenerator;
/**
 * Generate invalid CreateUserRequest objects for negative testing
 */
const invalidCreateUserRequestGenerator = () => fast_check_1.default.oneof(
// Missing username
fast_check_1.default.record({
    role: (0, exports.validRoleGenerator)(),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Invalid username
fast_check_1.default.record({
    username: (0, exports.invalidUsernameGenerator)(),
    role: (0, exports.validRoleGenerator)(),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Missing role
fast_check_1.default.record({
    username: (0, exports.validUsernameGenerator)(),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Invalid role
fast_check_1.default.record({
    username: (0, exports.validUsernameGenerator)(),
    role: (0, exports.invalidRoleGenerator)(),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Invalid status
fast_check_1.default.record({
    username: (0, exports.validUsernameGenerator)(),
    role: (0, exports.validRoleGenerator)(),
    status: (0, exports.invalidStatusGenerator)()
}), 
// Empty object
fast_check_1.default.constant({}), 
// Null/undefined
fast_check_1.default.constantFrom(null, undefined));
exports.invalidCreateUserRequestGenerator = invalidCreateUserRequestGenerator;
/**
 * Generate valid UpdateUserRequest objects
 */
const validUpdateUserRequestGenerator = () => fast_check_1.default.record({
    username: fast_check_1.default.option((0, exports.validUsernameGenerator)(), { nil: undefined }),
    role: fast_check_1.default.option((0, exports.validRoleGenerator)(), { nil: undefined }),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}).filter((req) => 
// At least one field should be present for a valid update
req.username !== undefined || req.role !== undefined || req.status !== undefined);
exports.validUpdateUserRequestGenerator = validUpdateUserRequestGenerator;
/**
 * Generate invalid UpdateUserRequest objects for negative testing
 */
const invalidUpdateUserRequestGenerator = () => fast_check_1.default.oneof(
// Invalid username
fast_check_1.default.record({
    username: (0, exports.invalidUsernameGenerator)(),
    role: fast_check_1.default.option((0, exports.validRoleGenerator)(), { nil: undefined }),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Invalid role
fast_check_1.default.record({
    username: fast_check_1.default.option((0, exports.validUsernameGenerator)(), { nil: undefined }),
    role: (0, exports.invalidRoleGenerator)(),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Invalid status
fast_check_1.default.record({
    username: fast_check_1.default.option((0, exports.validUsernameGenerator)(), { nil: undefined }),
    role: fast_check_1.default.option((0, exports.validRoleGenerator)(), { nil: undefined }),
    status: (0, exports.invalidStatusGenerator)()
}), 
// Attempt to modify immutable fields
fast_check_1.default.record({
    id: fast_check_1.default.uuid(),
    client_id: fast_check_1.default.string(),
    username: fast_check_1.default.option((0, exports.validUsernameGenerator)(), { nil: undefined }),
    role: fast_check_1.default.option((0, exports.validRoleGenerator)(), { nil: undefined }),
    status: fast_check_1.default.option((0, exports.validStatusGenerator)(), { nil: undefined })
}), 
// Empty object (no fields to update)
fast_check_1.default.constant({}), 
// Null/undefined
fast_check_1.default.constantFrom(null, undefined));
exports.invalidUpdateUserRequestGenerator = invalidUpdateUserRequestGenerator;
/**
 * Generate valid pagination parameters
 */
const validPaginationGenerator = () => fast_check_1.default.record({
    page: fast_check_1.default.integer({ min: 1, max: 1000 }),
    limit: fast_check_1.default.integer({ min: 1, max: 100 })
});
exports.validPaginationGenerator = validPaginationGenerator;
/**
 * Generate invalid pagination parameters for negative testing
 */
const invalidPaginationGenerator = () => fast_check_1.default.oneof(
// Invalid page (zero or negative)
fast_check_1.default.record({
    page: fast_check_1.default.integer({ max: 0 }),
    limit: fast_check_1.default.integer({ min: 1, max: 100 })
}), 
// Invalid limit (zero, negative, or too large)
fast_check_1.default.record({
    page: fast_check_1.default.integer({ min: 1, max: 1000 }),
    limit: fast_check_1.default.oneof(fast_check_1.default.integer({ max: 0 }), fast_check_1.default.integer({ min: 101, max: 1000 }))
}), 
// Non-integer values
fast_check_1.default.record({
    page: fast_check_1.default.oneof(fast_check_1.default.float(), fast_check_1.default.string(), fast_check_1.default.constant(null)),
    limit: fast_check_1.default.oneof(fast_check_1.default.float(), fast_check_1.default.string(), fast_check_1.default.constant(null))
}));
exports.invalidPaginationGenerator = invalidPaginationGenerator;
/**
 * Generate valid UUID strings
 */
const validUuidGenerator = () => fast_check_1.default.uuid();
exports.validUuidGenerator = validUuidGenerator;
/**
 * Generate invalid UUID strings for negative testing
 */
const invalidUuidGenerator = () => fast_check_1.default.oneof(fast_check_1.default.constant(''), fast_check_1.default.constant('invalid-uuid'), fast_check_1.default.constant('123'), fast_check_1.default.constant('not-a-uuid-at-all'), fast_check_1.default.string({ minLength: 1, maxLength: 20 }).filter((s) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s)));
exports.invalidUuidGenerator = invalidUuidGenerator;
//# sourceMappingURL=user-generators.js.map
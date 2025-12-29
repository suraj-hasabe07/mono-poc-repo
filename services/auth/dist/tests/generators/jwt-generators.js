"use strict";
/**
 * JWT token generators for property-based testing
 * Generates valid and invalid JWT tokens for authentication testing
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.createExpiredTestToken = exports.createTestToken = exports.malformedAuthHeaderGenerator = exports.invalidTokenGenerator = exports.expiredTokenGenerator = exports.validNonAdminTokenGenerator = exports.validEmployeeTokenGenerator = exports.validManagerTokenGenerator = exports.validAdminTokenGenerator = exports.expiredJwtPayloadGenerator = exports.validJwtPayloadGenerator = exports.TEST_JWT_SECRET = void 0;
const fast_check_1 = __importDefault(require("fast-check"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const User_1 = require("../../src/models/User");
// Test JWT secret (for testing only)
exports.TEST_JWT_SECRET = 'test-secret-key-for-property-testing';
/**
 * Generate valid JWT payload
 */
const validJwtPayloadGenerator = () => fast_check_1.default.record({
    id: fast_check_1.default.uuid(),
    role: fast_check_1.default.constantFrom(User_1.UserRole.ADMIN, User_1.UserRole.MANAGER, User_1.UserRole.EMPLOYEE),
    client_id: fast_check_1.default.string({ minLength: 5, maxLength: 20 }),
    exp: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }), // 1-24 hours from now
    iat: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) }) // Up to 1 hour ago
});
exports.validJwtPayloadGenerator = validJwtPayloadGenerator;
/**
 * Generate expired JWT payload
 */
const expiredJwtPayloadGenerator = () => fast_check_1.default.record({
    id: fast_check_1.default.uuid(),
    role: fast_check_1.default.constantFrom(User_1.UserRole.ADMIN, User_1.UserRole.MANAGER, User_1.UserRole.EMPLOYEE),
    client_id: fast_check_1.default.string({ minLength: 5, maxLength: 20 }),
    exp: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) - 86400, max: Math.floor(Date.now() / 1000) - 1 }), // 1 second to 24 hours ago
    iat: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) - 172800, max: Math.floor(Date.now() / 1000) - 3600 }) // 1-48 hours ago
});
exports.expiredJwtPayloadGenerator = expiredJwtPayloadGenerator;
/**
 * Generate valid ADMIN JWT token
 */
const validAdminTokenGenerator = () => fast_check_1.default.record({
    id: fast_check_1.default.uuid(),
    role: fast_check_1.default.constant(User_1.UserRole.ADMIN),
    client_id: fast_check_1.default.string({ minLength: 5, maxLength: 20 }),
    exp: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }),
    iat: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) })
}).map(payload => jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET));
exports.validAdminTokenGenerator = validAdminTokenGenerator;
/**
 * Generate valid MANAGER JWT token
 */
const validManagerTokenGenerator = () => fast_check_1.default.record({
    id: fast_check_1.default.uuid(),
    role: fast_check_1.default.constant(User_1.UserRole.MANAGER),
    client_id: fast_check_1.default.string({ minLength: 5, maxLength: 20 }),
    exp: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }),
    iat: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) })
}).map(payload => jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET));
exports.validManagerTokenGenerator = validManagerTokenGenerator;
/**
 * Generate valid EMPLOYEE JWT token
 */
const validEmployeeTokenGenerator = () => fast_check_1.default.record({
    id: fast_check_1.default.uuid(),
    role: fast_check_1.default.constant(User_1.UserRole.EMPLOYEE),
    client_id: fast_check_1.default.string({ minLength: 5, maxLength: 20 }),
    exp: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) + 3600, max: Math.floor(Date.now() / 1000) + 86400 }),
    iat: fast_check_1.default.integer({ min: Math.floor(Date.now() / 1000) - 3600, max: Math.floor(Date.now() / 1000) })
}).map(payload => jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET));
exports.validEmployeeTokenGenerator = validEmployeeTokenGenerator;
/**
 * Generate non-ADMIN JWT tokens (MANAGER or EMPLOYEE)
 */
const validNonAdminTokenGenerator = () => fast_check_1.default.oneof((0, exports.validManagerTokenGenerator)(), (0, exports.validEmployeeTokenGenerator)());
exports.validNonAdminTokenGenerator = validNonAdminTokenGenerator;
/**
 * Generate expired JWT tokens
 */
const expiredTokenGenerator = () => (0, exports.expiredJwtPayloadGenerator)().map(payload => jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET));
exports.expiredTokenGenerator = expiredTokenGenerator;
/**
 * Generate invalid JWT tokens for negative testing
 */
const invalidTokenGenerator = () => fast_check_1.default.oneof(fast_check_1.default.constant(''), // Empty token
fast_check_1.default.constant('invalid.token.format'), // Invalid format
fast_check_1.default.constant('Bearer invalid-token'), // Invalid with Bearer prefix
fast_check_1.default.string({ minLength: 10, maxLength: 100 }).filter(s => !s.includes('.')), // Random string without dots
fast_check_1.default.constantFrom('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature', // Invalid signature
'invalid.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.invalid', // Invalid header
'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid-payload.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c' // Invalid payload
), 
// Token with wrong secret
(0, exports.validJwtPayloadGenerator)().map(payload => jsonwebtoken_1.default.sign(payload, 'wrong-secret')));
exports.invalidTokenGenerator = invalidTokenGenerator;
/**
 * Generate malformed Authorization headers
 */
const malformedAuthHeaderGenerator = () => fast_check_1.default.oneof(fast_check_1.default.constant(''), // Empty header
fast_check_1.default.constant('Bearer'), // Missing token
fast_check_1.default.constant('Basic dXNlcjpwYXNz'), // Wrong auth type
fast_check_1.default.constant('Token abc123'), // Wrong prefix
(0, exports.validAdminTokenGenerator)(), // Missing Bearer prefix
(0, exports.validAdminTokenGenerator)().map(token => `bearer ${token}`), // Wrong case
(0, exports.validAdminTokenGenerator)().map(token => `Bearer  ${token}`), // Extra space
fast_check_1.default.string({ minLength: 1, maxLength: 50 }) // Random string
);
exports.malformedAuthHeaderGenerator = malformedAuthHeaderGenerator;
/**
 * Utility function to create test JWT tokens with specific roles
 */
const createTestToken = (role, expiresIn = '1h') => {
    const payload = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        role,
        client_id: `client_${role.toLowerCase()}`,
        iat: Math.floor(Date.now() / 1000)
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET, { expiresIn });
};
exports.createTestToken = createTestToken;
/**
 * Utility function to create expired test JWT token
 */
const createExpiredTestToken = (role) => {
    const payload = {
        id: '123e4567-e89b-12d3-a456-426614174000',
        role,
        client_id: `client_${role.toLowerCase()}`,
        exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
        iat: Math.floor(Date.now() / 1000) - 7200 // Issued 2 hours ago
    };
    return jsonwebtoken_1.default.sign(payload, exports.TEST_JWT_SECRET);
};
exports.createExpiredTestToken = createExpiredTestToken;
//# sourceMappingURL=jwt-generators.js.map
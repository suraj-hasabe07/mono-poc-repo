import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import fc from 'fast-check';
import dotenv from 'dotenv';
import { createUser, deleteUserById, getAllUsers, verifyPassword, } from './User.js';
// Load environment variables
dotenv.config({ path: 'backend/.env' });
// Generators for property-based testing - use UUID to ensure uniqueness
const usernameArb = fc.tuple(fc.stringMatching(/^[a-zA-Z0-9_]{3,10}$/), fc.hexaString({ minLength: 4, maxLength: 4 }))
    .map(([base, suffix]) => `${base}_${suffix}`);
const emailArb = fc.tuple(fc.stringMatching(/^[a-zA-Z0-9]{5,10}$/), fc.hexaString({ minLength: 4, maxLength: 4 }))
    .map(([base, suffix]) => `${base}_${suffix}@test.example.com`);
const passwordArb = fc.stringMatching(/^[a-zA-Z0-9!@#$%^&*]{8,32}$/);
const mfaSecretArb = fc.hexaString({ minLength: 32, maxLength: 32 });
describe('User Model - Property-Based Tests', () => {
    beforeAll(async () => {
        // Clean up any test data before running tests
        const users = await getAllUsers();
        for (const user of users) {
            await deleteUserById(user.id);
        }
    });
    afterAll(async () => {
        // Clean up test data after running tests
        const users = await getAllUsers();
        for (const user of users) {
            await deleteUserById(user.id);
        }
    });
    describe('Property 1: Successful registration creates account with MFA', () => {
        it('should create a user with MFA secret when valid registration data is provided', async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, mfaSecretArb, async (username, email, password, mfaSecret) => {
                // Feature: auth-system, Property 1: Successful registration creates account with MFA
                // Validates: Requirements 1.1, 1.4
                const user = await createUser({
                    username,
                    email,
                    password,
                    mfaSecret,
                });
                // Verify user was created
                expect(user.id).toBeTruthy();
                expect(user.username).toBe(username);
                expect(user.email).toBe(email);
                expect(user.mfaSecret).toBe(mfaSecret);
                expect(user.createdAt).toBeTruthy();
                expect(user.updatedAt).toBeTruthy();
                // Verify password was hashed (not stored as plain text)
                expect(user.passwordHash).not.toBe(password);
                // Verify password hash is valid
                const passwordValid = await verifyPassword(password, user.passwordHash);
                expect(passwordValid).toBe(true);
                // Clean up
                await deleteUserById(user.id);
            }), { numRuns: 100 });
        }, 60000); // Increase timeout to 60 seconds for bcrypt operations
    });
    describe('Property 2: Duplicate registration rejection', () => {
        it('should reject registration when username or email already exists', async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, mfaSecretArb, async (username, email, password, mfaSecret) => {
                // Feature: auth-system, Property 2: Duplicate registration rejection
                // Validates: Requirements 1.2
                // Create first user
                const user1 = await createUser({
                    username,
                    email,
                    password,
                    mfaSecret,
                });
                // Attempt to create duplicate with same username
                let duplicateUsernameError = false;
                try {
                    await createUser({
                        username, // Same username
                        email: `different-${email}`,
                        password,
                        mfaSecret,
                    });
                }
                catch (error) {
                    duplicateUsernameError = true;
                }
                // Attempt to create duplicate with same email
                let duplicateEmailError = false;
                try {
                    await createUser({
                        username: `different-${username}`,
                        email, // Same email
                        password,
                        mfaSecret,
                    });
                }
                catch (error) {
                    duplicateEmailError = true;
                }
                // Both should fail (database constraint)
                expect(duplicateUsernameError).toBe(true);
                expect(duplicateEmailError).toBe(true);
                // Clean up
                await deleteUserById(user1.id);
            }), { numRuns: 10 });
        }, 15000); // Increase timeout to 15 seconds for bcrypt operations
    });
    describe('Property 3: Invalid registration data rejection', () => {
        it('should reject registration with invalid email format', async () => {
            // Feature: auth-system, Property 3: Invalid registration data rejection
            // Validates: Requirements 1.3
            // Generator for invalid emails (missing @, missing domain, etc.)
            const invalidEmailArb = fc.oneof(fc.string().filter(s => !s.includes('@')), // No @ symbol
            fc.string().map(s => `${s}@`), // Missing domain
            fc.string().map(s => `@${s}`), // Missing local part
            fc.string().map(s => `${s}@nodomain`), // Missing TLD
            fc.constant(''));
            await fc.assert(fc.asyncProperty(usernameArb, invalidEmailArb, passwordArb, mfaSecretArb, async (username, invalidEmail, password, mfaSecret) => {
                let error = false;
                try {
                    await createUser({
                        username,
                        email: invalidEmail,
                        password,
                        mfaSecret,
                    });
                }
                catch (err) {
                    error = true;
                }
                // Should reject invalid email
                expect(error).toBe(true);
            }), { numRuns: 100 });
        });
        it('should reject registration with weak password', async () => {
            // Feature: auth-system, Property 3: Invalid registration data rejection
            // Validates: Requirements 1.3
            // Generator for weak passwords (less than 8 characters)
            const weakPasswordArb = fc.string({ maxLength: 7 });
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, weakPasswordArb, mfaSecretArb, async (username, email, weakPassword, mfaSecret) => {
                let error = false;
                try {
                    await createUser({
                        username,
                        email,
                        password: weakPassword,
                        mfaSecret,
                    });
                }
                catch (err) {
                    error = true;
                }
                // Should reject weak password
                expect(error).toBe(true);
            }), { numRuns: 100 });
        });
        it('should reject registration with invalid username format', async () => {
            // Feature: auth-system, Property 3: Invalid registration data rejection
            // Validates: Requirements 1.3
            // Generator for invalid usernames (too short, empty, or with invalid characters)
            const invalidUsernameArb = fc.oneof(fc.string({ maxLength: 2 }), // Too short (less than 3 chars)
            fc.constant(''), // Empty string
            fc.string().filter(s => s.length > 0 && !/^[a-zA-Z0-9_]+$/.test(s)));
            await fc.assert(fc.asyncProperty(invalidUsernameArb, emailArb, passwordArb, mfaSecretArb, async (invalidUsername, email, password, mfaSecret) => {
                // Skip if username happens to be valid (edge case with filter)
                if (invalidUsername.length >= 3 && /^[a-zA-Z0-9_]+$/.test(invalidUsername)) {
                    return;
                }
                let error = false;
                try {
                    await createUser({
                        username: invalidUsername,
                        email,
                        password,
                        mfaSecret,
                    });
                }
                catch (err) {
                    error = true;
                }
                // Should reject invalid username
                expect(error).toBe(true);
            }), { numRuns: 100 });
        });
    });
});
//# sourceMappingURL=User.test.js.map
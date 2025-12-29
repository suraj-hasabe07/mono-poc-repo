import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import fc from 'fast-check';
import dotenv from 'dotenv';
import { createUser, deleteUserById, getAllUsers } from '../models/User.js';
import { initiateLogin, completeLogin } from './AuthService.js';
import { clearAllSessions } from './SessionService.js';
import speakeasy from 'speakeasy';
// Load environment variables
dotenv.config({ path: 'backend/.env' });
// Generators for property-based testing
const usernameArb = fc.tuple(fc.stringMatching(/^[a-zA-Z0-9_]{3,10}$/), fc.hexaString({ minLength: 4, maxLength: 4 }))
    .map(([base, suffix]) => `${base}_${suffix}`);
const emailArb = fc.tuple(fc.stringMatching(/^[a-zA-Z0-9]{5,10}$/), fc.hexaString({ minLength: 4, maxLength: 4 }))
    .map(([base, suffix]) => `${base}_${suffix}@test.example.com`);
const passwordArb = fc.stringMatching(/^[a-zA-Z0-9!@#$%^&*]{8,32}$/);
const deviceIdArb = fc.uuid();
describe('AuthService - Property-Based Tests', () => {
    beforeAll(async () => {
        // Clean up any test data before running tests
        const users = await getAllUsers();
        for (const user of users) {
            await deleteUserById(user.id);
        }
        clearAllSessions();
    });
    afterAll(async () => {
        // Clean up test data after running tests
        const users = await getAllUsers();
        for (const user of users) {
            await deleteUserById(user.id);
        }
        clearAllSessions();
    });
    describe('Property 4: Valid credentials verification', () => {
        it('should successfully verify valid credentials for any registered user', async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, async (username, email, password) => {
                // Feature: auth-system, Property 4: Valid credentials verification
                // Validates: Requirements 2.1
                // Generate MFA secret
                const mfaSecret = speakeasy.generateSecret({ length: 32 });
                // Create user
                const user = await createUser({
                    username,
                    email,
                    password,
                    mfaSecret: mfaSecret.base32,
                });
                // Test login with username
                const resultWithUsername = await initiateLogin(username, password);
                expect(resultWithUsername.success).toBe(true);
                expect(resultWithUsername.userId).toBe(user.id);
                expect(resultWithUsername.requiresMFA).toBe(true);
                expect(resultWithUsername.error).toBeUndefined();
                // Test login with email
                const resultWithEmail = await initiateLogin(email, password);
                expect(resultWithEmail.success).toBe(true);
                expect(resultWithEmail.userId).toBe(user.id);
                expect(resultWithEmail.requiresMFA).toBe(true);
                expect(resultWithEmail.error).toBeUndefined();
                // Clean up
                await deleteUserById(user.id);
            }), { numRuns: 50 });
        }, 60000); // Increase timeout to 60 seconds for bcrypt operations
    });
    describe('Property 5: Invalid credentials rejection', () => {
        it('should reject login attempts with wrong password for any registered user', async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, passwordArb, async (username, email, correctPassword, wrongPassword) => {
                // Feature: auth-system, Property 5: Invalid credentials rejection
                // Validates: Requirements 2.2
                // Skip if passwords happen to be the same
                if (correctPassword === wrongPassword) {
                    return;
                }
                // Generate MFA secret
                const mfaSecret = speakeasy.generateSecret({ length: 32 });
                // Create user with correct password
                const user = await createUser({
                    username,
                    email,
                    password: correctPassword,
                    mfaSecret: mfaSecret.base32,
                });
                // Test login with wrong password using username
                const resultWithUsername = await initiateLogin(username, wrongPassword);
                expect(resultWithUsername.success).toBe(false);
                expect(resultWithUsername.userId).toBeUndefined();
                expect(resultWithUsername.error).toBe('Invalid credentials');
                // Test login with wrong password using email
                const resultWithEmail = await initiateLogin(email, wrongPassword);
                expect(resultWithEmail.success).toBe(false);
                expect(resultWithEmail.userId).toBeUndefined();
                expect(resultWithEmail.error).toBe('Invalid credentials');
                // Clean up
                await deleteUserById(user.id);
            }), { numRuns: 50 });
        }, 60000); // Increase timeout for bcrypt operations
        it('should reject login attempts with non-existent username or email', async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, async (nonExistentUsername, nonExistentEmail, password) => {
                // Feature: auth-system, Property 5: Invalid credentials rejection
                // Validates: Requirements 2.2
                // Test login with non-existent username
                const resultWithUsername = await initiateLogin(nonExistentUsername, password);
                expect(resultWithUsername.success).toBe(false);
                expect(resultWithUsername.userId).toBeUndefined();
                expect(resultWithUsername.error).toBe('Invalid credentials');
                // Test login with non-existent email
                const resultWithEmail = await initiateLogin(nonExistentEmail, password);
                expect(resultWithEmail.success).toBe(false);
                expect(resultWithEmail.userId).toBeUndefined();
                expect(resultWithEmail.error).toBe('Invalid credentials');
            }), { numRuns: 100 });
        });
    });
    describe('Property 8: MFA success creates session', () => {
        it('should create a session when MFA verification succeeds for any user', async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, deviceIdArb, async (username, email, password, deviceId) => {
                // Feature: auth-system, Property 8: MFA success creates session
                // Validates: Requirements 3.3
                // Generate MFA secret
                const mfaSecret = speakeasy.generateSecret({ length: 32 });
                // Create user
                const user = await createUser({
                    username,
                    email,
                    password,
                    mfaSecret: mfaSecret.base32,
                });
                // Generate valid TOTP code
                const validCode = speakeasy.totp({
                    secret: mfaSecret.base32,
                    encoding: 'base32',
                });
                // Complete login with valid MFA code
                const session = await completeLogin(user.id, validCode, deviceId);
                // Verify session was created
                expect(session).not.toBeNull();
                expect(session?.sessionId).toBeTruthy();
                expect(session?.userId).toBe(user.id);
                expect(session?.deviceId).toBe(deviceId);
                expect(session?.token).toBeTruthy();
                expect(session?.createdAt).toBeTruthy();
                expect(session?.expiresAt).toBeTruthy();
                expect(session?.isActive).toBe(true);
                // Clean up
                await deleteUserById(user.id);
                if (session) {
                    clearAllSessions();
                }
            }), { numRuns: 100 });
        }, 30000); // Increase timeout for bcrypt operations
    });
});
//# sourceMappingURL=AuthService.test.js.map
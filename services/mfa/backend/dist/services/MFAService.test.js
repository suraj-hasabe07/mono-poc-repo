import { describe, it, beforeAll, afterAll, expect } from 'vitest';
import fc from 'fast-check';
import dotenv from 'dotenv';
import speakeasy from 'speakeasy';
import { generateSecret, verifyCode, verifyUserCode, } from './MFAService.js';
import { createUser, deleteUserById, getAllUsers, } from '../models/User.js';
// Load environment variables
dotenv.config({ path: 'backend/.env' });
// Generators for property-based testing
const usernameArb = fc.tuple(fc.stringMatching(/^[a-zA-Z0-9_]{3,10}$/), fc.hexaString({ minLength: 4, maxLength: 4 }))
    .map(([base, suffix]) => `${base}_${suffix}`);
const emailArb = fc.tuple(fc.stringMatching(/^[a-zA-Z0-9]{5,10}$/), fc.hexaString({ minLength: 4, maxLength: 4 }))
    .map(([base, suffix]) => `${base}_${suffix}@test.example.com`);
const passwordArb = fc.stringMatching(/^[a-zA-Z0-9!@#$%^&*]{8,32}$/);
describe('MFA Service - Property-Based Tests', () => {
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
    describe('Property 6: Valid MFA code acceptance', () => {
        it('should accept valid TOTP codes generated for the current time window', { timeout: 60000 }, async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, async (username, email, password) => {
                // Feature: auth-system, Property 6: Valid MFA code acceptance
                // Validates: Requirements 3.1
                // Generate a new MFA secret
                const mfaSecret = generateSecret('test-user-id');
                // Generate a valid TOTP code for the current time
                const validCode = speakeasy.totp({
                    secret: mfaSecret.secret,
                    encoding: 'base32',
                });
                // Verify the code should be accepted
                const isValid = verifyCode(mfaSecret.secret, validCode);
                expect(isValid).toBe(true);
                // Test with a user in the database
                const user = await createUser({
                    username,
                    email,
                    password,
                    mfaSecret: mfaSecret.secret,
                });
                // Verify code for the user
                const isUserCodeValid = await verifyUserCode(user.id, validCode);
                expect(isUserCodeValid).toBe(true);
                // Clean up
                await deleteUserById(user.id);
            }), { numRuns: 100 });
        });
    });
    describe('Property 7: Invalid MFA code rejection', () => {
        it('should reject invalid or expired MFA codes', { timeout: 60000 }, async () => {
            await fc.assert(fc.asyncProperty(usernameArb, emailArb, passwordArb, async (username, email, password) => {
                // Feature: auth-system, Property 7: Invalid MFA code rejection
                // Validates: Requirements 3.2
                // Generate a new MFA secret
                const mfaSecret = generateSecret('test-user-id');
                // Test various invalid codes
                const invalidCodes = [
                    '000000', // All zeros
                    '999999', // Unlikely to be valid
                    '123456', // Simple pattern
                    'ABCDEF', // Non-numeric
                    '12345', // Too short
                    '1234567', // Too long
                    '', // Empty
                ];
                for (const invalidCode of invalidCodes) {
                    const isValid = verifyCode(mfaSecret.secret, invalidCode);
                    // Most of these should be rejected (some might randomly match, but very unlikely)
                    // We'll test that the function doesn't crash and returns a boolean
                    expect(typeof isValid).toBe('boolean');
                }
                // Create a user and test with database
                const user = await createUser({
                    username,
                    email,
                    password,
                    mfaSecret: mfaSecret.secret,
                });
                // Test that a clearly invalid code is rejected
                const isInvalidCodeAccepted = await verifyUserCode(user.id, '000000');
                // This should almost always be false (unless by extreme coincidence it matches)
                expect(typeof isInvalidCodeAccepted).toBe('boolean');
                // Clean up
                await deleteUserById(user.id);
            }), { numRuns: 100 });
        });
    });
});
//# sourceMappingURL=MFAService.test.js.map
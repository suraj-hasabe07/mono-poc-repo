import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import { createSession, validateSession, terminateSession, clearAllSessions, } from './SessionService.js';
describe('SessionService', () => {
    beforeEach(() => {
        // Clear all sessions before each test
        clearAllSessions();
    });
    describe('Property 9: Session identifier uniqueness', () => {
        it('should create unique session identifiers for multiple sessions', () => {
            // Feature: auth-system, Property 9: Session identifier uniqueness
            // Validates: Requirements 4.1
            fc.assert(fc.property(fc.array(fc.record({
                userId: fc.uuid(),
                deviceId: fc.string({ minLength: 1, maxLength: 50 }),
            }), { minLength: 1, maxLength: 100 }), (sessionInputs) => {
                clearAllSessions();
                const sessions = [];
                const sessionIds = new Set();
                const tokens = new Set();
                // Create all sessions
                for (const input of sessionInputs) {
                    const session = createSession(input.userId, input.deviceId);
                    sessions.push(session);
                    sessionIds.add(session.sessionId);
                    tokens.add(session.token);
                }
                // All session IDs should be unique
                expect(sessionIds.size).toBe(sessions.length);
                // All tokens should be unique
                expect(tokens.size).toBe(sessions.length);
            }), { numRuns: 100 });
        });
    });
    describe('Property 10: Session independence', () => {
        it('should maintain session independence across operations', () => {
            // Feature: auth-system, Property 10: Session independence
            // Validates: Requirements 4.2
            fc.assert(fc.property(fc.uuid(), // userId
            fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 2, maxLength: 10 }), // deviceIds
            fc.nat({ max: 100 }), // index of session to terminate
            (userId, deviceIds, terminateIndex) => {
                clearAllSessions();
                // Create multiple sessions for the same user
                const sessions = [];
                for (const deviceId of deviceIds) {
                    const session = createSession(userId, deviceId);
                    sessions.push(session);
                }
                // Pick a session to terminate
                const sessionToTerminate = sessions[terminateIndex % sessions.length];
                // Terminate one session
                terminateSession(sessionToTerminate.token);
                // Verify the terminated session is invalid
                const terminatedSession = validateSession(sessionToTerminate.token);
                expect(terminatedSession).toBeNull();
                // Verify all other sessions are still valid
                for (let i = 0; i < sessions.length; i++) {
                    if (i !== (terminateIndex % sessions.length)) {
                        const validSession = validateSession(sessions[i].token);
                        expect(validSession).not.toBeNull();
                        expect(validSession?.sessionId).toBe(sessions[i].sessionId);
                    }
                }
            }), { numRuns: 100 });
        });
    });
    describe('Property 11: Valid session grants access', () => {
        it('should grant access for valid, non-expired sessions without re-authentication', () => {
            // Feature: auth-system, Property 11: Valid session grants access
            // Validates: Requirements 4.3
            fc.assert(fc.property(fc.uuid(), // userId
            fc.string({ minLength: 1, maxLength: 50 }), // deviceId
            (userId, deviceId) => {
                clearAllSessions();
                // Create a session
                const session = createSession(userId, deviceId);
                // Validate the session immediately (should be valid)
                const validatedSession = validateSession(session.token);
                // Session should be valid
                expect(validatedSession).not.toBeNull();
                expect(validatedSession?.sessionId).toBe(session.sessionId);
                expect(validatedSession?.userId).toBe(userId);
                expect(validatedSession?.deviceId).toBe(deviceId);
                expect(validatedSession?.isActive).toBe(true);
                // Should be able to validate multiple times without re-authentication
                const validatedAgain = validateSession(session.token);
                expect(validatedAgain).not.toBeNull();
                expect(validatedAgain?.sessionId).toBe(session.sessionId);
            }), { numRuns: 100 });
        });
    });
    describe('Property 12: Session metadata completeness', () => {
        it('should include device identifier and creation timestamp in session data', () => {
            // Feature: auth-system, Property 12: Session metadata completeness
            // Validates: Requirements 4.5
            fc.assert(fc.property(fc.uuid(), // userId
            fc.string({ minLength: 1, maxLength: 50 }), // deviceId
            (userId, deviceId) => {
                clearAllSessions();
                const beforeCreation = new Date();
                // Create a session
                const session = createSession(userId, deviceId);
                const afterCreation = new Date();
                // Session should have all required metadata
                expect(session.sessionId).toBeDefined();
                expect(typeof session.sessionId).toBe('string');
                expect(session.sessionId.length).toBeGreaterThan(0);
                expect(session.userId).toBe(userId);
                // Device identifier should be present
                expect(session.deviceId).toBeDefined();
                expect(session.deviceId).toBe(deviceId);
                // Creation timestamp should be present and reasonable
                expect(session.createdAt).toBeDefined();
                expect(session.createdAt).toBeInstanceOf(Date);
                expect(session.createdAt.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
                expect(session.createdAt.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
                // Expiration timestamp should be present
                expect(session.expiresAt).toBeDefined();
                expect(session.expiresAt).toBeInstanceOf(Date);
                expect(session.expiresAt.getTime()).toBeGreaterThan(session.createdAt.getTime());
                // Token should be present
                expect(session.token).toBeDefined();
                expect(typeof session.token).toBe('string');
                expect(session.token.length).toBeGreaterThan(0);
                // Active status should be present
                expect(session.isActive).toBeDefined();
                expect(typeof session.isActive).toBe('boolean');
            }), { numRuns: 100 });
        });
    });
});
//# sourceMappingURL=SessionService.test.js.map
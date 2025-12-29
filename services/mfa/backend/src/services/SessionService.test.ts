import { describe, it, expect, beforeEach } from 'vitest';
import * as fc from 'fast-check';
import {
  createSession,
  validateSession,
  getActiveSessions,
  terminateSession,
  terminateAllSessions,
  clearAllSessions,
  getSessionByToken,
  Session,
} from './SessionService.js';

describe('SessionService', () => {
  beforeEach(() => {
    // Clear all sessions before each test
    clearAllSessions();
  });

  describe('Property 9: Session identifier uniqueness', () => {
    it('should create unique session identifiers for multiple sessions', () => {
      // Feature: auth-system, Property 9: Session identifier uniqueness
      // Validates: Requirements 4.1
      
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              userId: fc.uuid(),
              deviceId: fc.string({ minLength: 1, maxLength: 50 }),
            }),
            { minLength: 1, maxLength: 100 }
          ),
          (sessionInputs) => {
            clearAllSessions();
            
            const sessions: Session[] = [];
            const sessionIds = new Set<string>();
            const tokens = new Set<string>();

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
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 10: Session independence', () => {
    it('should maintain session independence across operations', () => {
      // Feature: auth-system, Property 10: Session independence
      // Validates: Requirements 4.2
      
      fc.assert(
        fc.property(
          fc.uuid(), // userId
          fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 2, maxLength: 10 }), // deviceIds
          fc.nat({ max: 100 }), // index of session to terminate
          (userId, deviceIds, terminateIndex) => {
            clearAllSessions();
            
            // Create multiple sessions for the same user
            const sessions: Session[] = [];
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
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 11: Valid session grants access', () => {
    it('should grant access for valid, non-expired sessions without re-authentication', () => {
      // Feature: auth-system, Property 11: Valid session grants access
      // Validates: Requirements 4.3
      
      fc.assert(
        fc.property(
          fc.uuid(), // userId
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
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 12: Session metadata completeness', () => {
    it('should include device identifier and creation timestamp in session data', () => {
      // Feature: auth-system, Property 12: Session metadata completeness
      // Validates: Requirements 4.5
      
      fc.assert(
        fc.property(
          fc.uuid(), // userId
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
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 13: Global logout terminates all sessions', () => {
    it('should terminate all active sessions for a user when global logout is initiated', () => {
      // Feature: auth-system, Property 13: Global logout terminates all sessions
      // Validates: Requirements 5.1, 5.2
      
      fc.assert(
        fc.property(
          fc.uuid(), // userId
          fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 }), // deviceIds
          (userId, deviceIds) => {
            clearAllSessions();
            
            // Create multiple sessions for the same user
            const sessions: Session[] = [];
            for (const deviceId of deviceIds) {
              const session = createSession(userId, deviceId);
              sessions.push(session);
            }

            // Verify all sessions are initially valid
            for (const session of sessions) {
              const validSession = validateSession(session.token);
              expect(validSession).not.toBeNull();
            }

            // Perform global logout
            terminateAllSessions(userId);

            // Verify all sessions are now invalid
            for (const session of sessions) {
              const invalidSession = validateSession(session.token);
              expect(invalidSession).toBeNull();
            }

            // Verify getActiveSessions returns empty array
            const activeSessions = getActiveSessions(userId);
            expect(activeSessions).toHaveLength(0);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 14: Invalidated session rejection', () => {
    it('should reject access attempts with invalidated sessions', () => {
      // Feature: auth-system, Property 14: Invalidated session rejection
      // Validates: Requirements 5.3
      
      fc.assert(
        fc.property(
          fc.uuid(), // userId
          fc.string({ minLength: 1, maxLength: 50 }), // deviceId
          fc.boolean(), // whether to use global logout or single session logout
          (userId, deviceId, useGlobalLogout) => {
            clearAllSessions();
            
            // Create a session
            const session = createSession(userId, deviceId);

            // Verify session is initially valid
            const validSession = validateSession(session.token);
            expect(validSession).not.toBeNull();
            expect(validSession?.sessionId).toBe(session.sessionId);

            // Invalidate the session (either through single logout or global logout)
            if (useGlobalLogout) {
              terminateAllSessions(userId);
            } else {
              terminateSession(session.token);
            }

            // Attempt to access with invalidated session should be rejected
            const invalidSession = validateSession(session.token);
            expect(invalidSession).toBeNull();

            // Multiple attempts should continue to be rejected
            const stillInvalid = validateSession(session.token);
            expect(stillInvalid).toBeNull();
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});

import { v4 as uuidv4 } from 'uuid';
// In-memory session storage using Map
const sessionStore = new Map();
// Session expiration time: 24 hours
const SESSION_EXPIRATION_MS = 24 * 60 * 60 * 1000;
/**
 * Create a new session for a user on a specific device
 */
export function createSession(userId, deviceId) {
    const sessionId = uuidv4();
    const token = uuidv4(); // Using UUID as session token
    const createdAt = new Date();
    const expiresAt = new Date(createdAt.getTime() + SESSION_EXPIRATION_MS);
    const session = {
        sessionId,
        userId,
        deviceId,
        token,
        createdAt,
        expiresAt,
        isActive: true,
    };
    sessionStore.set(token, session);
    return session;
}
/**
 * Validate a session token and return the session if valid
 */
export function validateSession(sessionToken) {
    const session = sessionStore.get(sessionToken);
    if (!session) {
        return null;
    }
    // Check if session is active
    if (!session.isActive) {
        return null;
    }
    // Check if session has expired
    const now = new Date();
    if (now > session.expiresAt) {
        // Mark session as inactive
        session.isActive = false;
        sessionStore.set(sessionToken, session);
        return null;
    }
    return session;
}
/**
 * Get all active sessions for a specific user
 */
export function getActiveSessions(userId) {
    const sessions = [];
    const now = new Date();
    for (const session of sessionStore.values()) {
        if (session.userId === userId && session.isActive && now <= session.expiresAt) {
            sessions.push(session);
        }
    }
    return sessions;
}
/**
 * Terminate a single session by token
 */
export function terminateSession(sessionToken) {
    const session = sessionStore.get(sessionToken);
    if (session) {
        session.isActive = false;
        sessionStore.set(sessionToken, session);
    }
}
/**
 * Terminate all sessions for a specific user (global logout)
 */
export function terminateAllSessions(userId) {
    for (const [token, session] of sessionStore.entries()) {
        if (session.userId === userId) {
            session.isActive = false;
            sessionStore.set(token, session);
        }
    }
}
/**
 * Clear all sessions from the store (for testing purposes)
 */
export function clearAllSessions() {
    sessionStore.clear();
}
/**
 * Get session by token (for testing purposes)
 */
export function getSessionByToken(token) {
    return sessionStore.get(token) || null;
}
//# sourceMappingURL=SessionService.js.map
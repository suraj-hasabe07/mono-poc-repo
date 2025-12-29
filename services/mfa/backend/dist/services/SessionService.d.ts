export interface Session {
    sessionId: string;
    userId: string;
    deviceId: string;
    token: string;
    createdAt: Date;
    expiresAt: Date;
    isActive: boolean;
}
/**
 * Create a new session for a user on a specific device
 */
export declare function createSession(userId: string, deviceId: string): Session;
/**
 * Validate a session token and return the session if valid
 */
export declare function validateSession(sessionToken: string): Session | null;
/**
 * Get all active sessions for a specific user
 */
export declare function getActiveSessions(userId: string): Session[];
/**
 * Terminate a single session by token
 */
export declare function terminateSession(sessionToken: string): void;
/**
 * Terminate all sessions for a specific user (global logout)
 */
export declare function terminateAllSessions(userId: string): void;
/**
 * Clear all sessions from the store (for testing purposes)
 */
export declare function clearAllSessions(): void;
/**
 * Get session by token (for testing purposes)
 */
export declare function getSessionByToken(token: string): Session | null;
//# sourceMappingURL=SessionService.d.ts.map
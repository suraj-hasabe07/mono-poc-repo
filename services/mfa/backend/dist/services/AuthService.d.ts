import { Session } from './SessionService.js';
export interface LoginResult {
    success: boolean;
    userId?: string;
    requiresMFA?: boolean;
    error?: string;
}
/**
 * Initiate login by validating user credentials
 * Returns userId if credentials are valid, requiring MFA verification
 */
export declare function initiateLogin(usernameOrEmail: string, password: string): Promise<LoginResult>;
/**
 * Complete login by verifying MFA code and creating a session
 * Returns the created session if MFA verification succeeds
 */
export declare function completeLogin(userId: string, mfaCode: string, deviceId: string): Promise<Session | null>;
//# sourceMappingURL=AuthService.d.ts.map
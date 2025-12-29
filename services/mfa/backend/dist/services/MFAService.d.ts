export interface MFASecret {
    secret: string;
    qrCode: string;
    backupCodes: string[];
}
/**
 * Generate a new MFA secret for a user
 */
export declare function generateSecret(userId: string): MFASecret;
/**
 * Verify a TOTP code against a user's MFA secret
 * Allows 1 time window of tolerance for clock skew (30 seconds before/after)
 */
export declare function verifyCode(secret: string, code: string): boolean;
/**
 * Get the MFA secret for a user from the database
 */
export declare function getMFASecret(userId: string): Promise<string | null>;
/**
 * Store MFA secret for a user in the database
 */
export declare function storeMFASecret(userId: string, secret: string): Promise<void>;
/**
 * Generate and store a new MFA secret for a user
 */
export declare function setupMFA(userId: string): Promise<MFASecret>;
/**
 * Verify a TOTP code for a specific user
 */
export declare function verifyUserCode(userId: string, code: string): Promise<boolean>;
//# sourceMappingURL=MFAService.d.ts.map
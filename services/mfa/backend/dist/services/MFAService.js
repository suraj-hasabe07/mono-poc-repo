import speakeasy from 'speakeasy';
import { queryOne, query } from '../db/connection.js';
/**
 * Generate a new MFA secret for a user
 */
export function generateSecret(userId) {
    const secret = speakeasy.generateSecret({
        name: `Auth System (${userId})`,
        length: 32,
    });
    if (!secret.base32) {
        throw new Error('Failed to generate MFA secret');
    }
    // Generate backup codes (10 single-use codes)
    const backupCodes = [];
    for (let i = 0; i < 10; i++) {
        const code = Math.random().toString(36).substring(2, 10).toUpperCase();
        backupCodes.push(code);
    }
    return {
        secret: secret.base32,
        qrCode: secret.otpauth_url || '',
        backupCodes,
    };
}
/**
 * Verify a TOTP code against a user's MFA secret
 * Allows 1 time window of tolerance for clock skew (30 seconds before/after)
 */
export function verifyCode(secret, code) {
    return speakeasy.totp.verify({
        secret,
        encoding: 'base32',
        token: code,
        window: 1, // Allow 1 time window tolerance (30 seconds before/after)
    });
}
/**
 * Get the MFA secret for a user from the database
 */
export async function getMFASecret(userId) {
    const result = await queryOne('SELECT mfa_secret FROM users WHERE id = $1', [userId]);
    return result?.mfa_secret || null;
}
/**
 * Store MFA secret for a user in the database
 */
export async function storeMFASecret(userId, secret) {
    await query('UPDATE users SET mfa_secret = $1, updated_at = $2 WHERE id = $3', [secret, new Date(), userId]);
}
/**
 * Generate and store a new MFA secret for a user
 */
export async function setupMFA(userId) {
    const mfaSecret = generateSecret(userId);
    await storeMFASecret(userId, mfaSecret.secret);
    return mfaSecret;
}
/**
 * Verify a TOTP code for a specific user
 */
export async function verifyUserCode(userId, code) {
    const secret = await getMFASecret(userId);
    if (!secret) {
        return false;
    }
    return verifyCode(secret, code);
}
//# sourceMappingURL=MFAService.js.map
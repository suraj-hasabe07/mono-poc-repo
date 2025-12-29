import { findUserByUsername, findUserByEmail, verifyPassword } from '../models/User.js';
import { verifyUserCode } from './MFAService.js';
import { createSession } from './SessionService.js';
/**
 * Initiate login by validating user credentials
 * Returns userId if credentials are valid, requiring MFA verification
 */
export async function initiateLogin(usernameOrEmail, password) {
    // Find user by username or email
    let user = await findUserByUsername(usernameOrEmail);
    if (!user) {
        user = await findUserByEmail(usernameOrEmail);
    }
    // Validate credentials
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
        return {
            success: false,
            error: 'Invalid credentials',
        };
    }
    // Credentials valid, require MFA
    return {
        success: true,
        userId: user.id,
        requiresMFA: true,
    };
}
/**
 * Complete login by verifying MFA code and creating a session
 * Returns the created session if MFA verification succeeds
 */
export async function completeLogin(userId, mfaCode, deviceId) {
    // Verify MFA code
    const isValid = await verifyUserCode(userId, mfaCode);
    if (!isValid) {
        return null;
    }
    // Create and return session
    const session = createSession(userId, deviceId);
    return session;
}
//# sourceMappingURL=AuthService.js.map
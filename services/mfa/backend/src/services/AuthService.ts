import { findUserByUsername, findUserByEmail, verifyPassword, User } from '../models/User.js';
import { verifyUserCode } from './MFAService.js';
import { createSession, Session } from './SessionService.js';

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
export async function initiateLogin(
  usernameOrEmail: string,
  password: string
): Promise<LoginResult> {
  // Find user by username or email
  let user: User | null = await findUserByUsername(usernameOrEmail);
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
export async function completeLogin(
  userId: string,
  mfaCode: string,
  deviceId: string
): Promise<Session | null> {
  // Verify MFA code
  const isValid = await verifyUserCode(userId, mfaCode);
  if (!isValid) {
    return null;
  }

  // Create and return session
  const session = createSession(userId, deviceId);
  return session;
}

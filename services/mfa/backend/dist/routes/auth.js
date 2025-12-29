import { Router } from 'express';
import { createUser, userExists } from '../models/User.js';
import { generateSecret } from '../services/MFAService.js';
import { validateSession, terminateSession, terminateAllSessions } from '../services/SessionService.js';
import { initiateLogin, completeLogin } from '../services/AuthService.js';
import { validateRegistration, validateLogin, validateMFAVerification } from '../middleware/validation.js';
const router = Router();
/**
 * POST /api/auth/register
 * Register a new user with MFA enabled
 */
router.post('/register', validateRegistration, async (req, res) => {
    try {
        const { username, email, password } = req.body;
        // Check if user already exists
        const exists = await userExists(username, email);
        if (exists) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'USER_EXISTS',
                    message: 'Username or email already exists',
                },
            });
        }
        // Generate MFA secret
        const mfaSecret = generateSecret(username);
        // Create user
        const user = await createUser({
            username,
            email,
            password,
            mfaSecret: mfaSecret.secret,
        });
        // Return success with MFA setup info
        return res.status(201).json({
            success: true,
            data: {
                userId: user.id,
                username: user.username,
                email: user.email,
                mfa: {
                    secret: mfaSecret.secret,
                    qrCode: mfaSecret.qrCode,
                    backupCodes: mfaSecret.backupCodes,
                },
            },
        });
    }
    catch (error) {
        // Handle validation errors
        if (error.message.includes('Invalid') || error.message.includes('must be')) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'VALIDATION_ERROR',
                    message: error.message,
                },
            });
        }
        // Handle other errors
        console.error('Registration error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred during registration',
            },
        });
    }
});
/**
 * POST /api/auth/login
 * Initiate login by validating credentials
 */
router.post('/login', validateLogin, async (req, res) => {
    try {
        const { usernameOrEmail, password } = req.body;
        // Use AuthService to initiate login
        const result = await initiateLogin(usernameOrEmail, password);
        if (!result.success) {
            return res.status(401).json({
                success: false,
                error: {
                    code: 'INVALID_CREDENTIALS',
                    message: result.error || 'Invalid credentials',
                },
            });
        }
        // Return success with userId for MFA verification
        return res.status(200).json({
            success: true,
            data: {
                userId: result.userId,
                requiresMFA: result.requiresMFA,
            },
        });
    }
    catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred during login',
            },
        });
    }
});
/**
 * POST /api/auth/verify-mfa
 * Complete login by verifying MFA code and creating session
 */
router.post('/verify-mfa', validateMFAVerification, async (req, res) => {
    try {
        const { userId, mfaCode, deviceId } = req.body;
        // Use AuthService to complete login
        const session = await completeLogin(userId, mfaCode, deviceId);
        if (!session) {
            return res.status(401).json({
                success: false,
                error: {
                    code: 'INVALID_MFA_CODE',
                    message: 'Invalid or expired MFA code',
                },
            });
        }
        // Set session token in HTTP-only cookie
        res.cookie('sessionToken', session.token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            maxAge: 24 * 60 * 60 * 1000, // 24 hours
        });
        // Return success with session info
        return res.status(200).json({
            success: true,
            data: {
                sessionId: session.sessionId,
                token: session.token,
                expiresAt: session.expiresAt,
            },
        });
    }
    catch (error) {
        console.error('MFA verification error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred during MFA verification',
            },
        });
    }
});
/**
 * POST /api/auth/logout
 * Logout from current session
 */
router.post('/logout', async (req, res) => {
    try {
        const sessionToken = req.cookies.sessionToken;
        if (!sessionToken) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'NO_SESSION',
                    message: 'No active session found',
                },
            });
        }
        // Terminate the session
        terminateSession(sessionToken);
        // Clear the cookie
        res.clearCookie('sessionToken');
        return res.status(200).json({
            success: true,
            message: 'Logged out successfully',
        });
    }
    catch (error) {
        console.error('Logout error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred during logout',
            },
        });
    }
});
/**
 * POST /api/auth/logout-all
 * Global logout - terminate all sessions for the user
 */
router.post('/logout-all', async (req, res) => {
    try {
        const sessionToken = req.cookies.sessionToken;
        if (!sessionToken) {
            return res.status(400).json({
                success: false,
                error: {
                    code: 'NO_SESSION',
                    message: 'No active session found',
                },
            });
        }
        // Validate session to get userId
        const session = validateSession(sessionToken);
        if (!session) {
            return res.status(401).json({
                success: false,
                error: {
                    code: 'INVALID_SESSION',
                    message: 'Invalid or expired session',
                },
            });
        }
        // Terminate all sessions for the user
        terminateAllSessions(session.userId);
        // Clear the cookie
        res.clearCookie('sessionToken');
        return res.status(200).json({
            success: true,
            message: 'Logged out from all devices successfully',
        });
    }
    catch (error) {
        console.error('Global logout error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred during global logout',
            },
        });
    }
});
/**
 * GET /api/auth/session
 * Validate current session
 */
router.get('/session', async (req, res) => {
    try {
        const sessionToken = req.cookies.sessionToken;
        if (!sessionToken) {
            return res.status(401).json({
                success: false,
                error: {
                    code: 'NO_SESSION',
                    message: 'No active session found',
                },
            });
        }
        // Validate session
        const session = validateSession(sessionToken);
        if (!session) {
            return res.status(401).json({
                success: false,
                error: {
                    code: 'INVALID_SESSION',
                    message: 'Invalid or expired session',
                },
            });
        }
        return res.status(200).json({
            success: true,
            data: {
                sessionId: session.sessionId,
                userId: session.userId,
                deviceId: session.deviceId,
                expiresAt: session.expiresAt,
            },
        });
    }
    catch (error) {
        console.error('Session validation error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred during session validation',
            },
        });
    }
});
export default router;
//# sourceMappingURL=auth.js.map
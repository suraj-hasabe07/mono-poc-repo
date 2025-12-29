import { Router } from 'express';
import { authenticateSession } from '../middleware/auth.js';
import { getActiveSessions } from '../services/SessionService.js';
const router = Router();
/**
 * GET /api/user/profile
 * Get authenticated user profile
 * Requires authentication middleware
 */
router.get('/profile', authenticateSession, async (req, res) => {
    try {
        // User info is attached by authentication middleware
        if (!req.user) {
            return res.status(401).json({
                success: false,
                error: {
                    code: 'UNAUTHORIZED',
                    message: 'User not authenticated',
                },
            });
        }
        // Get active sessions for the user
        const activeSessions = getActiveSessions(req.user.id);
        return res.status(200).json({
            success: true,
            data: {
                user: {
                    id: req.user.id,
                    username: req.user.username,
                    email: req.user.email,
                },
                currentSession: req.session ? {
                    sessionId: req.session.sessionId,
                    deviceId: req.session.deviceId,
                    createdAt: req.session.createdAt,
                    expiresAt: req.session.expiresAt,
                } : null,
                activeSessions: activeSessions.map(session => ({
                    sessionId: session.sessionId,
                    deviceId: session.deviceId,
                    createdAt: session.createdAt,
                    expiresAt: session.expiresAt,
                })),
            },
        });
    }
    catch (error) {
        console.error('Profile fetch error:', error);
        return res.status(500).json({
            success: false,
            error: {
                code: 'INTERNAL_ERROR',
                message: 'An error occurred while fetching profile',
            },
        });
    }
});
export default router;
//# sourceMappingURL=user.js.map
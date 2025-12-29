import { Request, Response, NextFunction } from 'express';
import { validateSession } from '../services/SessionService.js';
import { findUserById } from '../models/User.js';

// Extend Express Request type to include user info
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        username: string;
        email: string;
      };
      session?: {
        sessionId: string;
        userId: string;
        deviceId: string;
        token: string;
        createdAt: Date;
        expiresAt: Date;
      };
    }
  }
}

/**
 * Authentication middleware
 * Validates session token from cookies and attaches user info to request
 */
export async function authenticateSession(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Extract session token from cookies
    const sessionToken = req.cookies.sessionToken;

    if (!sessionToken) {
      res.status(401).json({
        success: false,
        error: {
          code: 'NO_SESSION',
          message: 'Authentication required',
        },
      });
      return;
    }

    // Validate session
    const session = validateSession(sessionToken);
    if (!session) {
      res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_SESSION',
          message: 'Invalid or expired session',
        },
      });
      return;
    }

    // Get user info
    const user = await findUserById(session.userId);
    if (!user) {
      res.status(401).json({
        success: false,
        error: {
          code: 'USER_NOT_FOUND',
          message: 'User not found',
        },
      });
      return;
    }

    // Attach user and session info to request
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
    };

    req.session = {
      sessionId: session.sessionId,
      userId: session.userId,
      deviceId: session.deviceId,
      token: session.token,
      createdAt: session.createdAt,
      expiresAt: session.expiresAt,
    };

    next();
  } catch (error) {
    console.error('Authentication middleware error:', error);
    res.status(500).json({
      success: false,
      error: {
        code: 'INTERNAL_ERROR',
        message: 'An error occurred during authentication',
      },
    });
  }
}

/**
 * Optional authentication middleware
 * Attaches user info if session is valid, but doesn't block if not
 */
export async function optionalAuthentication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const sessionToken = req.cookies.sessionToken;

    if (sessionToken) {
      const session = validateSession(sessionToken);
      if (session) {
        const user = await findUserById(session.userId);
        if (user) {
          req.user = {
            id: user.id,
            username: user.username,
            email: user.email,
          };
          req.session = {
            sessionId: session.sessionId,
            userId: session.userId,
            deviceId: session.deviceId,
            token: session.token,
            createdAt: session.createdAt,
            expiresAt: session.expiresAt,
          };
        }
      }
    }

    next();
  } catch (error) {
    console.error('Optional authentication middleware error:', error);
    next();
  }
}

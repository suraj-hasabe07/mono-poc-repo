import { Request, Response, NextFunction } from 'express';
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
export declare function authenticateSession(req: Request, res: Response, next: NextFunction): Promise<void>;
/**
 * Optional authentication middleware
 * Attaches user info if session is valid, but doesn't block if not
 */
export declare function optionalAuthentication(req: Request, res: Response, next: NextFunction): Promise<void>;
//# sourceMappingURL=auth.d.ts.map
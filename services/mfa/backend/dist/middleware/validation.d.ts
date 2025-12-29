import { Request, Response, NextFunction } from 'express';
/**
 * Middleware to validate registration input
 */
export declare function validateRegistration(req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
/**
 * Middleware to validate login input
 */
export declare function validateLogin(req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
/**
 * Middleware to validate MFA verification input
 */
export declare function validateMFAVerification(req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=validation.d.ts.map
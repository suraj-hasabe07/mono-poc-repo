import { Request, Response, NextFunction } from 'express';
/**
 * Error response type
 */
export interface ErrorResponse {
    success: false;
    error: {
        code: string;
        message: string;
        fields?: Record<string, string>;
    };
}
/**
 * Custom error class for application errors
 */
export declare class AppError extends Error {
    statusCode: number;
    code: string;
    fields?: Record<string, string>;
    constructor(message: string, statusCode: number, code: string, fields?: Record<string, string>);
}
/**
 * Format error response
 */
export declare function formatErrorResponse(message: string, code: string, fields?: Record<string, string>): ErrorResponse;
/**
 * Global error handling middleware
 * This should be the last middleware in the chain
 */
export declare function errorHandler(err: Error | AppError, req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>>;
/**
 * Async handler wrapper to catch errors in async route handlers
 */
export declare function asyncHandler(fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): (req: Request, res: Response, next: NextFunction) => void;
//# sourceMappingURL=errorHandler.d.ts.map
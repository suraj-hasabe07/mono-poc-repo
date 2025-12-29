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
export class AppError extends Error {
  statusCode: number;
  code: string;
  fields?: Record<string, string>;

  constructor(message: string, statusCode: number, code: string, fields?: Record<string, string>) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.fields = fields;
    this.name = 'AppError';
  }
}

/**
 * Sanitize error message to remove sensitive information
 */
function sanitizeErrorMessage(message: string): string {
  // Remove potential sensitive patterns
  const sensitivePatterns = [
    /password[:\s]*[^\s]*/gi,
    /token[:\s]*[^\s]*/gi,
    /secret[:\s]*[^\s]*/gi,
    /key[:\s]*[^\s]*/gi,
    /hash[:\s]*[^\s]*/gi,
    /Bearer\s+[^\s]+/gi,
    /[^\s]+@[^\s]+\.[^\s]+/g, // emails - simplified pattern to catch more variations
    /\b\d{3}-\d{2}-\d{4}\b/g, // SSN-like patterns
  ];

  let sanitized = message;
  sensitivePatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  });

  return sanitized;
}

/**
 * Format error response
 */
export function formatErrorResponse(
  message: string,
  code: string,
  fields?: Record<string, string>
): ErrorResponse {
  return {
    success: false,
    error: {
      code,
      message: sanitizeErrorMessage(message),
      ...(fields && { fields }),
    },
  };
}

/**
 * Log error details (server-side only)
 */
function logError(error: Error | AppError, req: Request) {
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;
  const ip = req.ip;

  console.error('=== Error Log ===');
  console.error(`Timestamp: ${timestamp}`);
  console.error(`Method: ${method}`);
  console.error(`Path: ${path}`);
  console.error(`IP: ${ip}`);
  console.error(`Error Name: ${error.name}`);
  console.error(`Error Message: ${error.message}`);
  
  if (error instanceof AppError) {
    console.error(`Status Code: ${error.statusCode}`);
    console.error(`Error Code: ${error.code}`);
    if (error.fields) {
      console.error(`Fields: ${JSON.stringify(error.fields)}`);
    }
  }
  
  console.error(`Stack: ${error.stack}`);
  console.error('================');
}

/**
 * Global error handling middleware
 * This should be the last middleware in the chain
 */
export function errorHandler(
  err: Error | AppError,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Log the error with details
  logError(err, req);

  // Handle AppError instances
  if (err instanceof AppError) {
    return res.status(err.statusCode).json(
      formatErrorResponse(err.message, err.code, err.fields)
    );
  }

  // Handle validation errors from libraries
  if (err.name === 'ValidationError') {
    return res.status(400).json(
      formatErrorResponse('Validation failed', 'VALIDATION_ERROR')
    );
  }

  // Handle database errors
  if (err.name === 'QueryFailedError' || err.message.includes('database')) {
    return res.status(500).json(
      formatErrorResponse('A database error occurred', 'DATABASE_ERROR')
    );
  }

  // Handle JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json(
      formatErrorResponse('Invalid or expired token', 'INVALID_TOKEN')
    );
  }

  // Default to 500 Internal Server Error
  return res.status(500).json(
    formatErrorResponse(
      'An unexpected error occurred',
      'INTERNAL_ERROR'
    )
  );
}

/**
 * Async handler wrapper to catch errors in async route handlers
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

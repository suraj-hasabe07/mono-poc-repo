import { Request, Response, NextFunction } from 'express';
import { ErrorResponse } from '../types/auth';
import { logger } from '../utils/logger';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  logger.error('Error occurred:', err);

  // OpenAPI validation errors
  if (err.status && err.errors) {
    const errorResponse: ErrorResponse = {
      error: 'VALIDATION_ERROR',
      message: err.message || 'Request validation failed',
      statusCode: err.status
    };
    res.status(err.status).json(errorResponse);
    return;
  }

  // JWT authentication errors
  if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError') {
    const errorResponse: ErrorResponse = {
      error: 'UNAUTHORIZED',
      message: 'Invalid or missing authentication token',
      statusCode: 401
    };
    res.status(401).json(errorResponse);
    return;
  }

  // Custom application errors
  if (err.statusCode) {
    const errorResponse: ErrorResponse = {
      error: err.error || 'APPLICATION_ERROR',
      message: err.message,
      statusCode: err.statusCode
    };
    res.status(err.statusCode).json(errorResponse);
    return;
  }

  // Default server error
  const errorResponse: ErrorResponse = {
    error: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
    statusCode: 500
  };
  
  res.status(500).json(errorResponse);
};
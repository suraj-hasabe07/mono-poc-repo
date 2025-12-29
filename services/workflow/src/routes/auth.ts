import { Router, Request, Response } from 'express';
import { LoginRequest, LoginResponse, ErrorResponse } from '../types/auth';
import { JWTService } from '../services/jwtService';
import { logger } from '../utils/logger';

const router = Router();

// POST /login - Authentication endpoint
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const loginRequest: LoginRequest = req.body;
    
    logger.info('Login attempt for user:', loginRequest.username);
    
    // Basic validation (OpenAPI validator handles schema validation)
    if (!loginRequest.username || !loginRequest.password) {
      const errorResponse: ErrorResponse = {
        error: 'BAD_REQUEST',
        message: 'Username and password are required',
        statusCode: 400
      };
      res.status(400).json(errorResponse);
      return;
    }

    // Generate JWT token with ADMIN role (hardcoded for demo)
    // In a real implementation, this would validate credentials against a database
    const userId = `user-${loginRequest.username}`;
    const token = JWTService.generateToken(userId, 'ADMIN');
    
    const response: LoginResponse = {
      token: token,
      expiresIn: JWTService.getExpirationTime(),
      tokenType: 'Bearer'
    };

    logger.info('Login successful for user:', loginRequest.username);
    res.status(200).json(response);
    
  } catch (error) {
    logger.error('Login error:', error);
    const errorResponse: ErrorResponse = {
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Authentication service error',
      statusCode: 500
    };
    res.status(500).json(errorResponse);
  }
});

export { router as authRouter };
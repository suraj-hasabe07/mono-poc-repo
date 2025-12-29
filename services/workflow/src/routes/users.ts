import { Router, Request, Response } from 'express';
import { UsersResponse, ErrorResponse, User } from '../types/auth';
import { logger } from '../utils/logger';

const router = Router();

// GET /users - Protected endpoint (ADMIN only)
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    logger.info('Users endpoint accessed');
    
    // For now, return placeholder data
    // JWT validation and RBAC will be implemented in task 4
    const mockUsers: User[] = [
      {
        id: 'user-1',
        username: 'admin',
        role: 'ADMIN'
      },
      {
        id: 'user-2', 
        username: 'user1',
        role: 'USER'
      }
    ];

    const response: UsersResponse = {
      users: mockUsers
    };

    logger.info('Users data retrieved successfully');
    res.status(200).json(response);
    
  } catch (error) {
    logger.error('Users endpoint error:', error);
    const errorResponse: ErrorResponse = {
      error: 'INTERNAL_SERVER_ERROR',
      message: 'Users service error',
      statusCode: 500
    };
    res.status(500).json(errorResponse);
  }
});

export { router as usersRouter };
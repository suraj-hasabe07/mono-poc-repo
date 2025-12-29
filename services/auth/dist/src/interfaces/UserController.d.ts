/**
 * User Controller interface defining HTTP request/response handling
 * Handles REST API endpoints for user management
 */
import { Response } from 'express';
import { AuthenticatedRequest } from '../middleware/auth';
/**
 * User Controller interface for handling HTTP operations
 */
export interface UserController {
    /**
     * Handle POST /users - Create new user
     * @param req Express request with CreateUserRequest body
     * @param res Express response
     */
    createUser(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Handle GET /users/{id} - Get user by ID
     * @param req Express request with id parameter
     * @param res Express response
     */
    getUserById(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Handle GET /users - List all users with pagination
     * @param req Express request with pagination query parameters
     * @param res Express response
     */
    getAllUsers(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Handle PUT /users/{id} - Update user
     * @param req Express request with id parameter and UpdateUserRequest body
     * @param res Express response
     */
    updateUser(req: AuthenticatedRequest, res: Response): Promise<void>;
    /**
     * Handle DELETE /users/{id} - Delete user
     * @param req Express request with id parameter
     * @param res Express response
     */
    deleteUser(req: AuthenticatedRequest, res: Response): Promise<void>;
}
//# sourceMappingURL=UserController.d.ts.map
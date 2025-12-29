/**
 * User Controller implementation for handling HTTP requests
 * Implements REST API endpoints for user management with ADMIN-only access control
 */
import { Response } from 'express';
import { UserController as IUserController } from '../interfaces/UserController';
import { AuthenticatedRequest } from '../middleware/auth';
import { UserService } from '../interfaces/UserService';
/**
 * User Controller implementation
 * Handles HTTP requests and responses for all user CRUD operations
 */
export declare class UserController implements IUserController {
    private readonly userService;
    constructor(userService: UserService);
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
    /**
     * Handle errors and send appropriate HTTP responses
     * @param error Error object
     * @param res Express response object
     */
    private handleError;
}
//# sourceMappingURL=UserController.d.ts.map
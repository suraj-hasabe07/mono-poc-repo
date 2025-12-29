/**
 * User Controller implementation for handling HTTP requests
 * Implements REST API endpoints for user management with ADMIN-only access control
 */

import { Response } from 'express';
import { UserController as IUserController } from '../interfaces/UserController';
import { AuthenticatedRequest } from '../middleware/auth';
import { UserService } from '../interfaces/UserService';
import { CreateUserRequest, UpdateUserRequest, PaginationParams, UserStatus } from '../models/User';
import { 
  formatSuccessResponse, 
  formatErrorResponse, 
  createErrorResponse,
  HTTP_STATUS,
  STANDARD_HEADERS
} from '../utils/response-formatter';
import { 
  ValidationError, 
  UserApiError,
  UserNotFoundError
} from '../types/errors';







/**
 * User Controller implementation
 * Handles HTTP requests and responses for all user CRUD operations
 */
export class UserController implements IUserController {
  constructor(private readonly userService: UserService) {}

  /**
   * Handle POST /users - Create new user
   * @param req Express request with CreateUserRequest body
   * @param res Express response
   */
  async createUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Set standard headers
      res.set(STANDARD_HEADERS);

      // Validate content type
      if (!req.is('application/json')) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid content type', 'Content-Type must be application/json'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Validate request body exists
      if (!req.body || Object.keys(req.body).length === 0) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Request body is required', 'POST /users requires a JSON body with user data'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Ensure ABAC context is available
      if (!req.abacContext) {
        const errorResponse = formatErrorResponse(
          new ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'),
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Extract user data from request body
      const userData: CreateUserRequest = {
        username: req.body.username,
        role: req.body.role,
        status: req.body.status
      };

      // Create user through service layer with ABAC context
      const createdUser = await this.userService.createUser(userData, req.abacContext);

      // Return 201 Created with user data
      const successResponse = formatSuccessResponse(createdUser, HTTP_STATUS.CREATED);
      res.status(HTTP_STATUS.CREATED).json(successResponse.data);

    } catch (error) {
      this.handleError(error, res);
    }
  }

  /**
   * Handle GET /users/{id} - Get user by ID
   * @param req Express request with id parameter
   * @param res Express response
   */
  async getUserById(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Set standard headers
      res.set(STANDARD_HEADERS);

      // Ensure ABAC context is available
      if (!req.abacContext) {
        const errorResponse = formatErrorResponse(
          new ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'),
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      const { id } = req.params;

      // Validate ID parameter
      if (!id || typeof id !== 'string' || id.trim() === '') {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid user ID', 'User ID must be a non-empty string'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Get user through service layer with ABAC context
      const user = await this.userService.getUserById(id, req.abacContext);

      if (!user) {
        const errorResponse = formatErrorResponse(
          new UserNotFoundError(`User with id ${id} not found`),
          HTTP_STATUS.NOT_FOUND
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Return 200 OK with user data
      const successResponse = formatSuccessResponse(user, HTTP_STATUS.OK);
      res.status(HTTP_STATUS.OK).json(successResponse.data);

    } catch (error) {
      this.handleError(error, res);
    }
  }

  /**
   * Handle GET /users - List all users with pagination
   * @param req Express request with pagination query parameters
   * @param res Express response
   */
  async getAllUsers(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Set standard headers
      res.set(STANDARD_HEADERS);

      // Ensure ABAC context is available
      if (!req.abacContext) {
        const errorResponse = formatErrorResponse(
          new ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'),
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Extract pagination parameters from query string
      const page = parseInt(req.query['page'] as string) || 1;
      const limit = parseInt(req.query['limit'] as string) || 20;
      
      // Extract optional status filter
      const statusFilter = req.query['status'] as UserStatus | undefined;

      // Validate pagination parameters
      if (page < 1) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid page parameter', 'Page must be a positive integer'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      if (limit < 1 || limit > 100) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid limit parameter', 'Limit must be between 1 and 100'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      const pagination: PaginationParams = { page, limit };

      // Get users through service layer with ABAC context
      const userListResponse = await this.userService.getAllUsers(pagination, req.abacContext, statusFilter);

      // Return 200 OK with user list and pagination metadata
      res.status(HTTP_STATUS.OK).json(userListResponse);

    } catch (error) {
      this.handleError(error, res);
    }
  }

  /**
   * Handle PUT /users/{id} - Update user
   * @param req Express request with id parameter and UpdateUserRequest body
   * @param res Express response
   */
  async updateUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Set standard headers
      res.set(STANDARD_HEADERS);

      // Ensure ABAC context is available
      if (!req.abacContext) {
        const errorResponse = formatErrorResponse(
          new ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'),
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Validate content type
      if (!req.is('application/json')) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid content type', 'Content-Type must be application/json'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      const { id } = req.params;

      // Validate ID parameter
      if (!id || typeof id !== 'string' || id.trim() === '') {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid user ID', 'User ID must be a non-empty string'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Validate request body exists
      if (!req.body || Object.keys(req.body).length === 0) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Request body is required', 'PUT /users/{id} requires a JSON body with update data'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Check for attempts to modify immutable fields
      if ('id' in req.body) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Cannot modify immutable field', 'Field "id" cannot be modified'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      if ('client_id' in req.body) {
        const errorResponse = formatErrorResponse(
          new ValidationError('Cannot modify immutable field', 'Field "client_id" cannot be modified'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Extract update data from request body
      const updateData: UpdateUserRequest = {
        username: req.body.username,
        role: req.body.role,
        status: req.body.status
      };

      // Update user through service layer with ABAC context
      const updatedUser = await this.userService.updateUser(id, updateData, req.abacContext);

      // Return 200 OK with updated user data
      const successResponse = formatSuccessResponse(updatedUser, HTTP_STATUS.OK);
      res.status(HTTP_STATUS.OK).json(successResponse.data);

    } catch (error) {
      this.handleError(error, res);
    }
  }

  /**
   * Handle DELETE /users/{id} - Delete user
   * @param req Express request with id parameter
   * @param res Express response
   */
  async deleteUser(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      // Set standard headers
      res.set(STANDARD_HEADERS);

      // Ensure ABAC context is available
      if (!req.abacContext) {
        const errorResponse = formatErrorResponse(
          new ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'),
          HTTP_STATUS.INTERNAL_SERVER_ERROR
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      const { id } = req.params;

      // Validate ID parameter
      if (!id || typeof id !== 'string' || id.trim() === '') {
        const errorResponse = formatErrorResponse(
          new ValidationError('Invalid user ID', 'User ID must be a non-empty string'),
          HTTP_STATUS.BAD_REQUEST
        );
        res.status(errorResponse.statusCode).json(errorResponse.error);
        return;
      }

      // Delete user through service layer with ABAC context
      await this.userService.deleteUser(id, req.abacContext);

      // Return 204 No Content on successful deletion
      res.status(HTTP_STATUS.NO_CONTENT).send();

    } catch (error) {
      this.handleError(error, res);
    }
  }

  /**
   * Handle errors and send appropriate HTTP responses
   * @param error Error object
   * @param res Express response object
   */
  private handleError(error: unknown, res: Response): void {
    // Prevent sending multiple responses
    if (res.headersSent) {
      return;
    }

    // Set standard headers if not already set
    if (!res.get('Content-Type')) {
      res.set(STANDARD_HEADERS);
    }

    let errorResponse;

    if (error instanceof UserApiError) {
      // Handle known API errors
      errorResponse = createErrorResponse(error);
    } else if (error instanceof Error) {
      // Handle generic errors
      errorResponse = createErrorResponse(error, 'An unexpected error occurred');
    } else {
      // Handle unknown error types
      errorResponse = formatErrorResponse(
        'An unknown error occurred',
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      );
    }

    res.status(errorResponse.statusCode).json(errorResponse.error);
  }
}
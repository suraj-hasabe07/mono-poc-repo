"use strict";
/**
 * User Controller implementation for handling HTTP requests
 * Implements REST API endpoints for user management with ADMIN-only access control
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserController = void 0;
const response_formatter_1 = require("../utils/response-formatter");
const errors_1 = require("../types/errors");
/**
 * User Controller implementation
 * Handles HTTP requests and responses for all user CRUD operations
 */
class UserController {
    userService;
    constructor(userService) {
        this.userService = userService;
    }
    /**
     * Handle POST /users - Create new user
     * @param req Express request with CreateUserRequest body
     * @param res Express response
     */
    async createUser(req, res) {
        try {
            // Set standard headers
            res.set(response_formatter_1.STANDARD_HEADERS);
            // Validate content type
            if (!req.is('application/json')) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid content type', 'Content-Type must be application/json'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Validate request body exists
            if (!req.body || Object.keys(req.body).length === 0) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Request body is required', 'POST /users requires a JSON body with user data'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Ensure ABAC context is available
            if (!req.abacContext) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'), response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Extract user data from request body
            const userData = {
                username: req.body.username,
                role: req.body.role,
                status: req.body.status
            };
            // Create user through service layer with ABAC context
            const createdUser = await this.userService.createUser(userData, req.abacContext);
            // Return 201 Created with user data
            const successResponse = (0, response_formatter_1.formatSuccessResponse)(createdUser, response_formatter_1.HTTP_STATUS.CREATED);
            res.status(response_formatter_1.HTTP_STATUS.CREATED).json(successResponse.data);
        }
        catch (error) {
            this.handleError(error, res);
        }
    }
    /**
     * Handle GET /users/{id} - Get user by ID
     * @param req Express request with id parameter
     * @param res Express response
     */
    async getUserById(req, res) {
        try {
            // Set standard headers
            res.set(response_formatter_1.STANDARD_HEADERS);
            // Ensure ABAC context is available
            if (!req.abacContext) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'), response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            const { id } = req.params;
            // Validate ID parameter
            if (!id || typeof id !== 'string' || id.trim() === '') {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid user ID', 'User ID must be a non-empty string'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Get user through service layer with ABAC context
            const user = await this.userService.getUserById(id, req.abacContext);
            if (!user) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.UserNotFoundError(`User with id ${id} not found`), response_formatter_1.HTTP_STATUS.NOT_FOUND);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Return 200 OK with user data
            const successResponse = (0, response_formatter_1.formatSuccessResponse)(user, response_formatter_1.HTTP_STATUS.OK);
            res.status(response_formatter_1.HTTP_STATUS.OK).json(successResponse.data);
        }
        catch (error) {
            this.handleError(error, res);
        }
    }
    /**
     * Handle GET /users - List all users with pagination
     * @param req Express request with pagination query parameters
     * @param res Express response
     */
    async getAllUsers(req, res) {
        try {
            // Set standard headers
            res.set(response_formatter_1.STANDARD_HEADERS);
            // Ensure ABAC context is available
            if (!req.abacContext) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'), response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Extract pagination parameters from query string
            const page = parseInt(req.query['page']) || 1;
            const limit = parseInt(req.query['limit']) || 20;
            // Extract optional status filter
            const statusFilter = req.query['status'];
            // Validate pagination parameters
            if (page < 1) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid page parameter', 'Page must be a positive integer'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            if (limit < 1 || limit > 100) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid limit parameter', 'Limit must be between 1 and 100'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            const pagination = { page, limit };
            // Get users through service layer with ABAC context
            const userListResponse = await this.userService.getAllUsers(pagination, req.abacContext, statusFilter);
            // Return 200 OK with user list and pagination metadata
            res.status(response_formatter_1.HTTP_STATUS.OK).json(userListResponse);
        }
        catch (error) {
            this.handleError(error, res);
        }
    }
    /**
     * Handle PUT /users/{id} - Update user
     * @param req Express request with id parameter and UpdateUserRequest body
     * @param res Express response
     */
    async updateUser(req, res) {
        try {
            // Set standard headers
            res.set(response_formatter_1.STANDARD_HEADERS);
            // Ensure ABAC context is available
            if (!req.abacContext) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'), response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Validate content type
            if (!req.is('application/json')) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid content type', 'Content-Type must be application/json'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            const { id } = req.params;
            // Validate ID parameter
            if (!id || typeof id !== 'string' || id.trim() === '') {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid user ID', 'User ID must be a non-empty string'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Validate request body exists
            if (!req.body || Object.keys(req.body).length === 0) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Request body is required', 'PUT /users/{id} requires a JSON body with update data'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Check for attempts to modify immutable fields
            if ('id' in req.body) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Cannot modify immutable field', 'Field "id" cannot be modified'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            if ('client_id' in req.body) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Cannot modify immutable field', 'Field "client_id" cannot be modified'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Extract update data from request body
            const updateData = {
                username: req.body.username,
                role: req.body.role,
                status: req.body.status
            };
            // Update user through service layer with ABAC context
            const updatedUser = await this.userService.updateUser(id, updateData, req.abacContext);
            // Return 200 OK with updated user data
            const successResponse = (0, response_formatter_1.formatSuccessResponse)(updatedUser, response_formatter_1.HTTP_STATUS.OK);
            res.status(response_formatter_1.HTTP_STATUS.OK).json(successResponse.data);
        }
        catch (error) {
            this.handleError(error, res);
        }
    }
    /**
     * Handle DELETE /users/{id} - Delete user
     * @param req Express request with id parameter
     * @param res Express response
     */
    async deleteUser(req, res) {
        try {
            // Set standard headers
            res.set(response_formatter_1.STANDARD_HEADERS);
            // Ensure ABAC context is available
            if (!req.abacContext) {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('ABAC context not available', 'Authentication middleware did not provide ABAC context'), response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            const { id } = req.params;
            // Validate ID parameter
            if (!id || typeof id !== 'string' || id.trim() === '') {
                const errorResponse = (0, response_formatter_1.formatErrorResponse)(new errors_1.ValidationError('Invalid user ID', 'User ID must be a non-empty string'), response_formatter_1.HTTP_STATUS.BAD_REQUEST);
                res.status(errorResponse.statusCode).json(errorResponse.error);
                return;
            }
            // Delete user through service layer with ABAC context
            await this.userService.deleteUser(id, req.abacContext);
            // Return 204 No Content on successful deletion
            res.status(response_formatter_1.HTTP_STATUS.NO_CONTENT).send();
        }
        catch (error) {
            this.handleError(error, res);
        }
    }
    /**
     * Handle errors and send appropriate HTTP responses
     * @param error Error object
     * @param res Express response object
     */
    handleError(error, res) {
        // Prevent sending multiple responses
        if (res.headersSent) {
            return;
        }
        // Set standard headers if not already set
        if (!res.get('Content-Type')) {
            res.set(response_formatter_1.STANDARD_HEADERS);
        }
        let errorResponse;
        if (error instanceof errors_1.UserApiError) {
            // Handle known API errors
            errorResponse = (0, response_formatter_1.createErrorResponse)(error);
        }
        else if (error instanceof Error) {
            // Handle generic errors
            errorResponse = (0, response_formatter_1.createErrorResponse)(error, 'An unexpected error occurred');
        }
        else {
            // Handle unknown error types
            errorResponse = (0, response_formatter_1.formatErrorResponse)('An unknown error occurred', response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
        }
        res.status(errorResponse.statusCode).json(errorResponse.error);
    }
}
exports.UserController = UserController;
//# sourceMappingURL=UserController.js.map
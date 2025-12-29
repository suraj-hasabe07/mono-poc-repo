"use strict";
/**
 * Main application entry point for Auth Service with User CRUD API
 * SPEC-D1 compliant implementation following auth-spec.yaml
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.startServer = exports.createApp = void 0;
const express_1 = __importDefault(require("express"));
const userRoutes_1 = require("./routes/userRoutes");
const userAuth_1 = require("./middleware/userAuth");
const response_formatter_1 = require("./utils/response-formatter");
/**
 * Create and configure Express application
 */
const createApp = () => {
    const app = (0, express_1.default)();
    // Middleware for parsing JSON requests with error handling
    app.use(express_1.default.json({
        limit: '10mb',
        strict: true,
        type: 'application/json'
    }));
    app.use(express_1.default.urlencoded({ extended: true }));
    // Handle JSON parsing errors
    app.use((error, _req, res, next) => {
        if (error instanceof SyntaxError && 'body' in error) {
            // JSON parsing error
            const errorResponse = (0, response_formatter_1.formatErrorResponse)('Invalid JSON in request body', response_formatter_1.HTTP_STATUS.BAD_REQUEST);
            return res.status(errorResponse.statusCode).json(errorResponse.error);
        }
        return next(error);
    });
    // Set standard headers for all responses
    app.use((_req, res, next) => {
        res.set(response_formatter_1.STANDARD_HEADERS);
        next();
    });
    // Health check endpoint
    app.get('/health', (_req, res) => {
        res.status(200).json({
            status: 'healthy',
            service: 'auth-service-user-crud',
            timestamp: new Date().toISOString()
        });
    });
    // Mount user routes at /users
    app.use('/users', userRoutes_1.userRouter);
    // Handle authentication and authorization errors
    app.use(userAuth_1.handleAuthError);
    // Global error handler for unhandled errors
    app.use((error, req, res, next) => {
        // Prevent sending multiple responses
        if (res.headersSent) {
            return next(error);
        }
        // Log error for debugging (in production, use proper logging)
        console.error('Unhandled error:', {
            message: error.message,
            stack: error.stack,
            url: req.url,
            method: req.method,
            timestamp: new Date().toISOString()
        });
        // Send standardized error response
        const errorResponse = (0, response_formatter_1.formatErrorResponse)('Internal server error', response_formatter_1.HTTP_STATUS.INTERNAL_SERVER_ERROR);
        res.status(errorResponse.statusCode).json(errorResponse.error);
    });
    // Handle 404 for unknown routes
    app.use('*', (req, res) => {
        const errorResponse = (0, response_formatter_1.formatErrorResponse)(`Route ${req.method} ${req.originalUrl} not found`, response_formatter_1.HTTP_STATUS.NOT_FOUND);
        res.status(errorResponse.statusCode).json(errorResponse.error);
    });
    return app;
};
exports.createApp = createApp;
/**
 * Start the server
 */
const startServer = () => {
    const app = createApp();
    const PORT = process.env['PORT'] || 3000;
    app.listen(PORT, () => {
        console.log(`Auth Service with User CRUD API running on port ${PORT}`);
        console.log(`Health check available at http://localhost:${PORT}/health`);
        console.log(`User API endpoints available at http://localhost:${PORT}/users`);
    });
};
exports.startServer = startServer;
// Start server if this file is run directly
if (require.main === module) {
    startServer();
}
//# sourceMappingURL=index.js.map
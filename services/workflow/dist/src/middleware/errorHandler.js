"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = void 0;
const logger_1 = require("../utils/logger");
const errorHandler = (err, req, res, next) => {
    logger_1.logger.error('Error occurred:', err);
    // OpenAPI validation errors
    if (err.status && err.errors) {
        const errorResponse = {
            error: 'VALIDATION_ERROR',
            message: err.message || 'Request validation failed',
            statusCode: err.status
        };
        res.status(err.status).json(errorResponse);
        return;
    }
    // JWT authentication errors
    if (err.name === 'UnauthorizedError' || err.name === 'JsonWebTokenError') {
        const errorResponse = {
            error: 'UNAUTHORIZED',
            message: 'Invalid or missing authentication token',
            statusCode: 401
        };
        res.status(401).json(errorResponse);
        return;
    }
    // Custom application errors
    if (err.statusCode) {
        const errorResponse = {
            error: err.error || 'APPLICATION_ERROR',
            message: err.message,
            statusCode: err.statusCode
        };
        res.status(err.statusCode).json(errorResponse);
        return;
    }
    // Default server error
    const errorResponse = {
        error: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred',
        statusCode: 500
    };
    res.status(500).json(errorResponse);
};
exports.errorHandler = errorHandler;
//# sourceMappingURL=errorHandler.js.map
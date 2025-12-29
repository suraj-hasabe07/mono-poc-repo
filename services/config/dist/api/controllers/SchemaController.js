"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchemaController = void 0;
const SchemaService_1 = require("../../services/SchemaService");
const ResponseFormatter_1 = require("../utils/ResponseFormatter");
class SchemaController {
    constructor(schemaService) {
        this.schemaService = schemaService || new SchemaService_1.SchemaService();
        this.responseFormatter = new ResponseFormatter_1.ResponseFormatter();
    }
    /**
     * Create a new schema
     * POST /schemas
     */
    async createSchema(req, res, next) {
        try {
            const createRequest = req.body;
            const schema = await this.schemaService.createSchema(createRequest);
            const response = {
                id: schema.id,
                name: schema.name,
                version: schema.version,
                schema_definition: schema.schema_definition,
                created_at: schema.created_at.toISOString(),
                updated_at: schema.updated_at.toISOString(),
                metadata: schema.metadata
            };
            res.status(201).json(this.responseFormatter.formatSuccessResponse(response));
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    }
    /**
     * Get a schema by ID
     * GET /schemas/:id
     */
    async getSchema(req, res, next) {
        try {
            const { id } = req.params;
            const schema = await this.schemaService.getSchemaById(id);
            if (!schema) {
                const errorResponse = {
                    error: 'Not Found',
                    message: `Schema with ID '${id}' not found`
                };
                res.status(404).json(errorResponse);
                return;
            }
            const response = {
                id: schema.id,
                name: schema.name,
                version: schema.version,
                schema_definition: schema.schema_definition,
                created_at: schema.created_at.toISOString(),
                updated_at: schema.updated_at.toISOString(),
                metadata: schema.metadata
            };
            res.status(200).json(this.responseFormatter.formatSuccessResponse(response));
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    }
    /**
     * Get all schemas
     * GET /schemas
     */
    async getAllSchemas(req, res, next) {
        try {
            const schemas = await this.schemaService.getAllSchemas();
            const response = schemas.map(schema => ({
                id: schema.id,
                name: schema.name,
                version: schema.version,
                schema_definition: schema.schema_definition,
                created_at: schema.created_at.toISOString(),
                updated_at: schema.updated_at.toISOString(),
                metadata: schema.metadata
            }));
            res.status(200).json(this.responseFormatter.formatSuccessResponse(response));
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    }
    /**
     * Update a schema by ID
     * PUT /schemas/:id
     */
    async updateSchema(req, res, next) {
        try {
            const { id } = req.params;
            const updates = req.body;
            const schema = await this.schemaService.updateSchema(id, updates);
            if (!schema) {
                const errorResponse = {
                    error: 'Not Found',
                    message: `Schema with ID '${id}' not found`
                };
                res.status(404).json(errorResponse);
                return;
            }
            const response = {
                id: schema.id,
                name: schema.name,
                version: schema.version,
                schema_definition: schema.schema_definition,
                created_at: schema.created_at.toISOString(),
                updated_at: schema.updated_at.toISOString(),
                metadata: schema.metadata
            };
            res.status(200).json(this.responseFormatter.formatSuccessResponse(response));
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    }
    /**
     * Delete a schema by ID
     * DELETE /schemas/:id
     */
    async deleteSchema(req, res, next) {
        try {
            const { id } = req.params;
            const deleted = await this.schemaService.deleteSchema(id);
            if (!deleted) {
                const errorResponse = {
                    error: 'Not Found',
                    message: `Schema with ID '${id}' not found`
                };
                res.status(404).json(errorResponse);
                return;
            }
            res.status(204).send();
        }
        catch (error) {
            this.handleError(error, res, next);
        }
    }
    /**
     * Handle errors and send appropriate HTTP responses with enhanced logging and monitoring
     */
    handleError(error, res, next) {
        const errorId = this.generateErrorId();
        const timestamp = new Date().toISOString();
        // Enhanced error logging with structured data
        this.logError('Controller error occurred', error, {
            errorId,
            timestamp,
            url: res.req?.url,
            method: res.req?.method,
            userAgent: res.req?.get('User-Agent'),
            ip: res.req?.ip
        });
        // Schema validation errors (400 Bad Request)
        if (error instanceof SchemaService_1.SchemaValidationError) {
            const errorResponse = {
                error: 'Validation Error',
                message: error.message,
                details: {
                    errors: error.errors,
                    errorId,
                    timestamp
                }
            };
            res.status(400).json(errorResponse);
            return;
        }
        // Data integrity errors (422 Unprocessable Entity)
        if (error instanceof SchemaService_1.IntegrityCheckError) {
            const errorResponse = {
                error: 'Data Integrity Error',
                message: error.message,
                details: {
                    originalError: error.originalError?.message,
                    errorId,
                    timestamp
                }
            };
            res.status(422).json(errorResponse);
            return;
        }
        // Database connection errors (503 Service Unavailable)
        if (this.isDatabaseConnectionError(error)) {
            const errorResponse = {
                error: 'Service Unavailable',
                message: 'Database service is temporarily unavailable. Please try again later.',
                details: {
                    errorId,
                    timestamp,
                    retryAfter: '30 seconds'
                }
            };
            res.status(503).json(errorResponse);
            return;
        }
        // Database query errors (500 Internal Server Error)
        if (this.isDatabaseQueryError(error)) {
            const errorResponse = {
                error: 'Database Error',
                message: 'A database error occurred while processing your request',
                details: {
                    errorId,
                    timestamp
                }
            };
            res.status(500).json(errorResponse);
            return;
        }
        // Timeout errors (408 Request Timeout)
        if (this.isTimeoutError(error)) {
            const errorResponse = {
                error: 'Request Timeout',
                message: 'The request took too long to process',
                details: {
                    errorId,
                    timestamp
                }
            };
            res.status(408).json(errorResponse);
            return;
        }
        // Rate limiting errors (429 Too Many Requests)
        if (this.isRateLimitError(error)) {
            const errorResponse = {
                error: 'Too Many Requests',
                message: 'Rate limit exceeded. Please try again later.',
                details: {
                    errorId,
                    timestamp,
                    retryAfter: '60 seconds'
                }
            };
            res.status(429).json(errorResponse);
            return;
        }
        // Pass unhandled errors to the global error handler with enhanced context
        error.errorId = errorId;
        error.timestamp = timestamp;
        next(error);
    }
    /**
     * Check if error is a database connection error
     */
    isDatabaseConnectionError(error) {
        return error.code === 'ECONNREFUSED' ||
            error.code === 'ENOTFOUND' ||
            error.code === 'ETIMEDOUT' ||
            error.code === 'ECONNRESET' ||
            error.name === 'DatabaseConnectionError';
    }
    /**
     * Check if error is a database query error
     */
    isDatabaseQueryError(error) {
        return error.name === 'DatabaseQueryError' ||
            error.name === 'DatabaseTransactionError' ||
            error.name === 'SchemaRepositoryError';
    }
    /**
     * Check if error is a timeout error
     */
    isTimeoutError(error) {
        return error.code === 'ETIMEDOUT' ||
            error.message?.includes('timeout') ||
            error.name === 'TimeoutError';
    }
    /**
     * Check if error is a rate limiting error
     */
    isRateLimitError(error) {
        return error.name === 'RateLimitError' ||
            error.code === 'RATE_LIMIT_EXCEEDED';
    }
    /**
     * Generate unique error ID for tracking
     */
    generateErrorId() {
        return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Enhanced error logging with structured data
     */
    logError(message, error, data) {
        console.error(JSON.stringify({
            level: 'error',
            message,
            component: 'SchemaController',
            error: {
                name: error.name,
                message: error.message,
                code: error.code,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            },
            ...data
        }));
    }
}
exports.SchemaController = SchemaController;
//# sourceMappingURL=SchemaController.js.map
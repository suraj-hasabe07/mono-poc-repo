"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Server = void 0;
// Express server setup for Dynamic Data Schema Management API
const express_1 = __importDefault(require("express"));
const SchemaController_1 = require("./api/controllers/SchemaController");
const SimpleEnhancedController_1 = require("./api/controllers/SimpleEnhancedController");
const RequestValidator_1 = require("./api/middleware/RequestValidator");
const ResponseFormatter_1 = require("./api/utils/ResponseFormatter");
class Server {
    constructor() {
        this.app = (0, express_1.default)();
        this.schemaController = new SchemaController_1.SchemaController();
        this.enhancedController = new SimpleEnhancedController_1.SimpleEnhancedController();
        this.requestValidator = new RequestValidator_1.RequestValidator();
        this.responseFormatter = new ResponseFormatter_1.ResponseFormatter();
        this.setupMiddleware();
        this.setupRoutes();
        this.setupErrorHandling();
    }
    setupMiddleware() {
        // Parse JSON bodies
        this.app.use(express_1.default.json({ limit: '10mb' }));
        // Parse URL-encoded bodies
        this.app.use(express_1.default.urlencoded({ extended: true }));
        // Add CORS headers
        this.app.use((req, res, next) => {
            res.header('Access-Control-Allow-Origin', '*');
            res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
            res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
            if (req.method === 'OPTIONS') {
                res.sendStatus(200);
            }
            else {
                next();
            }
        });
    }
    setupRoutes() {
        // Health check endpoint
        this.app.get('/health', (req, res) => {
            res.json({ status: 'healthy', timestamp: new Date().toISOString() });
        });
        // Enhanced Schema endpoints (with dynamic table creation)
        this.app.post('/schemas', this.requestValidator.validateCreateSchema.bind(this.requestValidator), (req, res) => {
            // Check if dynamic table creation is requested
            if (req.query.createTable === 'true') {
                return this.enhancedController.createSchemaWithTable(req, res);
            }
            else {
                return this.schemaController.createSchema(req, res, () => { });
            }
        });
        this.app.get('/schemas/:id', this.requestValidator.validateSchemaId.bind(this.requestValidator), this.schemaController.getSchema.bind(this.schemaController));
        // Get all schemas endpoint
        this.app.get('/schemas', this.schemaController.getAllSchemas.bind(this.schemaController));
        // Update schema endpoint
        this.app.put('/schemas/:id', this.requestValidator.validateSchemaId.bind(this.requestValidator), this.requestValidator.validateUpdateSchema.bind(this.requestValidator), this.schemaController.updateSchema.bind(this.schemaController));
        // Delete schema endpoint
        this.app.delete('/schemas/:id', this.requestValidator.validateSchemaId.bind(this.requestValidator), this.schemaController.deleteSchema.bind(this.schemaController));
        // Dynamic table management endpoints
        this.app.get('/schemas/:name/table/status', this.enhancedController.getTableStatus.bind(this.enhancedController));
        // Data management endpoints for schema tables
        this.app.post('/schemas/:name/data', this.enhancedController.insertSchemaData.bind(this.enhancedController));
        this.app.get('/schemas/:name/data', this.enhancedController.querySchemaData.bind(this.enhancedController));
    }
    setupErrorHandling() {
        // 404 handler for unknown routes with enhanced logging
        this.app.use('*', (req, res) => {
            const errorId = this.generateErrorId();
            const timestamp = new Date().toISOString();
            // Log 404 attempts for monitoring
            this.logInfo('Route not found', {
                errorId,
                timestamp,
                method: req.method,
                url: req.originalUrl,
                userAgent: req.get('User-Agent'),
                ip: req.ip
            });
            const errorResponse = {
                error: 'Not Found',
                message: `Route ${req.method} ${req.originalUrl} not found`,
                details: {
                    errorId,
                    timestamp,
                    availableRoutes: [
                        'GET /health',
                        'POST /schemas',
                        'GET /schemas',
                        'GET /schemas/:id',
                        'PUT /schemas/:id',
                        'DELETE /schemas/:id'
                    ]
                }
            };
            res.status(404).json(errorResponse);
        });
        // Global error handler with comprehensive error categorization and monitoring
        this.app.use((error, req, res, next) => {
            const errorId = error.errorId || this.generateErrorId();
            const timestamp = error.timestamp || new Date().toISOString();
            // Enhanced error logging with full context
            this.logError('Unhandled error in global handler', error, {
                errorId,
                timestamp,
                method: req.method,
                url: req.originalUrl,
                userAgent: req.get('User-Agent'),
                ip: req.ip,
                body: req.body ? Object.keys(req.body) : undefined,
                params: req.params,
                query: req.query
            });
            // Check if response was already sent
            if (res.headersSent) {
                this.logError('Cannot send error response - headers already sent', error, {
                    errorId,
                    timestamp
                });
                return;
            }
            // Categorize and handle different types of unhandled errors
            let statusCode = 500;
            let errorType = 'Internal Server Error';
            let message = 'An unexpected error occurred';
            let details = {
                errorId,
                timestamp
            };
            // Syntax errors (malformed JSON, etc.)
            if (error instanceof SyntaxError && error.message.includes('JSON')) {
                statusCode = 400;
                errorType = 'Bad Request';
                message = 'Invalid JSON in request body';
                details.syntaxError = true;
            }
            // Request entity too large
            else if (error.code === 'LIMIT_FILE_SIZE' || error.type === 'entity.too.large') {
                statusCode = 413;
                errorType = 'Payload Too Large';
                message = 'Request entity too large';
                details.maxSize = '10MB';
            }
            // Unsupported media type
            else if (error.type === 'charset.unsupported') {
                statusCode = 415;
                errorType = 'Unsupported Media Type';
                message = 'Unsupported character encoding';
            }
            // Add development details if in development mode
            else if (process.env.NODE_ENV === 'development') {
                details.stack = error.stack;
                details.originalError = error.message;
            }
            const errorResponse = {
                error: errorType,
                message,
                details
            };
            res.status(statusCode).json(errorResponse);
        });
    }
    /**
     * Generate unique error ID for tracking
     */
    generateErrorId() {
        return `srv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Enhanced logging with structured data
     */
    logInfo(message, data) {
        console.log(JSON.stringify({
            level: 'info',
            message,
            component: 'Server',
            ...data
        }));
    }
    /**
     * Enhanced error logging with structured data
     */
    logError(message, error, data) {
        console.error(JSON.stringify({
            level: 'error',
            message,
            component: 'Server',
            error: {
                name: error.name,
                message: error.message,
                code: error.code,
                type: error.type,
                stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
            },
            ...data
        }));
    }
    getApp() {
        return this.app;
    }
    start(port = 3000) {
        this.app.listen(port, () => {
            console.log(`Dynamic Data Schema Management API server running on port ${port}`);
        });
    }
}
exports.Server = Server;
// Export for testing
exports.default = Server;
//# sourceMappingURL=server.js.map
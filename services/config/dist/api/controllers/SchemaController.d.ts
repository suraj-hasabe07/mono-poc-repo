import { Request, Response, NextFunction } from 'express';
import { SchemaService } from '../../services/SchemaService';
export declare class SchemaController {
    private schemaService;
    private responseFormatter;
    constructor(schemaService?: SchemaService);
    /**
     * Create a new schema
     * POST /schemas
     */
    createSchema(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * Get a schema by ID
     * GET /schemas/:id
     */
    getSchema(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * Get all schemas
     * GET /schemas
     */
    getAllSchemas(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * Update a schema by ID
     * PUT /schemas/:id
     */
    updateSchema(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * Delete a schema by ID
     * DELETE /schemas/:id
     */
    deleteSchema(req: Request, res: Response, next: NextFunction): Promise<void>;
    /**
     * Handle errors and send appropriate HTTP responses with enhanced logging and monitoring
     */
    private handleError;
    /**
     * Check if error is a database connection error
     */
    private isDatabaseConnectionError;
    /**
     * Check if error is a database query error
     */
    private isDatabaseQueryError;
    /**
     * Check if error is a timeout error
     */
    private isTimeoutError;
    /**
     * Check if error is a rate limiting error
     */
    private isRateLimitError;
    /**
     * Generate unique error ID for tracking
     */
    private generateErrorId;
    /**
     * Enhanced error logging with structured data
     */
    private logError;
}
//# sourceMappingURL=SchemaController.d.ts.map
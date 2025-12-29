import { Request, Response, NextFunction } from 'express';
export declare class RequestValidator {
    /**
     * Validate create schema request body with detailed field-level feedback
     */
    validateCreateSchema(req: Request, res: Response, next: NextFunction): void;
    /**
     * Validate schema name field
     */
    private validateName;
    /**
     * Validate schema version field
     */
    private validateVersion;
    /**
     * Validate schema definition field
     */
    private validateSchemaDefinition;
    /**
     * Validate metadata field
     */
    private validateMetadata;
    /**
     * Send detailed validation error response
     */
    private sendValidationErrorResponse;
    /**
     * Validate schema ID parameter
     */
    validateSchemaId(req: Request, res: Response, next: NextFunction): void;
    /**
     * Validate update schema request body with detailed field-level feedback
     */
    validateUpdateSchema(req: Request, res: Response, next: NextFunction): void;
    /**
     * Generate unique error ID for tracking
     */
    private generateErrorId;
    /**
     * Enhanced logging with structured data
     */
    private logInfo;
    /**
     * Enhanced error logging with structured data
     */
    private logError;
}
//# sourceMappingURL=RequestValidator.d.ts.map
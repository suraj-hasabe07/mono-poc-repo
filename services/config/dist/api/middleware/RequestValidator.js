"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RequestValidator = void 0;
class RequestValidator {
    /**
     * Validate create schema request body with detailed field-level feedback
     */
    validateCreateSchema(req, res, next) {
        const validationErrors = [];
        const body = req.body;
        const errorId = this.generateErrorId();
        const timestamp = new Date().toISOString();
        // Log validation attempt
        this.logInfo('Validating create schema request', {
            errorId,
            timestamp,
            hasBody: !!body,
            bodyType: typeof body
        });
        // Check if body exists
        if (!body || typeof body !== 'object') {
            validationErrors.push({
                field: 'body',
                message: 'Request body is required and must be a valid JSON object',
                value: body,
                code: 'MISSING_BODY'
            });
            this.sendValidationErrorResponse(res, validationErrors, errorId, timestamp);
            return;
        }
        // Validate required fields with detailed feedback
        this.validateName(body.name, validationErrors);
        this.validateVersion(body.version, validationErrors);
        this.validateSchemaDefinition(body.schema_definition, validationErrors);
        this.validateMetadata(body.metadata, validationErrors);
        // Check for JSON serialization issues
        if (body.schema_definition) {
            try {
                JSON.stringify(body.schema_definition);
            }
            catch (error) {
                validationErrors.push({
                    field: 'schema_definition',
                    message: 'Schema definition must be serializable to JSON (no circular references)',
                    code: 'CIRCULAR_REFERENCE'
                });
            }
        }
        if (validationErrors.length > 0) {
            this.logError('Schema validation failed', validationErrors, {
                errorId,
                timestamp,
                errorCount: validationErrors.length
            });
            this.sendValidationErrorResponse(res, validationErrors, errorId, timestamp);
            return;
        }
        this.logInfo('Schema validation passed', {
            errorId,
            timestamp,
            schemaName: body.name,
            schemaVersion: body.version
        });
        next();
    }
    /**
     * Validate schema name field
     */
    validateName(name, errors) {
        if (name === undefined || name === null) {
            errors.push({
                field: 'name',
                message: 'Schema name is required',
                value: name,
                code: 'REQUIRED_FIELD'
            });
            return;
        }
        if (typeof name !== 'string') {
            errors.push({
                field: 'name',
                message: 'Schema name must be a string',
                value: name,
                code: 'INVALID_TYPE'
            });
            return;
        }
        if (name.trim() === '') {
            errors.push({
                field: 'name',
                message: 'Schema name cannot be empty or whitespace only',
                value: name,
                code: 'EMPTY_VALUE'
            });
            return;
        }
        if (name.length > 255) {
            errors.push({
                field: 'name',
                message: 'Schema name cannot exceed 255 characters',
                value: name,
                code: 'MAX_LENGTH_EXCEEDED'
            });
        }
        // Check for valid characters (alphanumeric, underscore, hyphen)
        if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
            errors.push({
                field: 'name',
                message: 'Schema name can only contain letters, numbers, underscores, and hyphens',
                value: name,
                code: 'INVALID_FORMAT'
            });
        }
    }
    /**
     * Validate schema version field
     */
    validateVersion(version, errors) {
        if (version === undefined || version === null) {
            errors.push({
                field: 'version',
                message: 'Schema version is required',
                value: version,
                code: 'REQUIRED_FIELD'
            });
            return;
        }
        if (typeof version !== 'string') {
            errors.push({
                field: 'version',
                message: 'Schema version must be a string',
                value: version,
                code: 'INVALID_TYPE'
            });
            return;
        }
        if (version.trim() === '') {
            errors.push({
                field: 'version',
                message: 'Schema version cannot be empty or whitespace only',
                value: version,
                code: 'EMPTY_VALUE'
            });
            return;
        }
        if (version.length > 50) {
            errors.push({
                field: 'version',
                message: 'Schema version cannot exceed 50 characters',
                value: version,
                code: 'MAX_LENGTH_EXCEEDED'
            });
        }
        // Check for valid version format (semantic versioning or similar)
        if (!/^[a-zA-Z0-9._-]+$/.test(version)) {
            errors.push({
                field: 'version',
                message: 'Schema version can only contain letters, numbers, dots, underscores, and hyphens',
                value: version,
                code: 'INVALID_FORMAT'
            });
        }
    }
    /**
     * Validate schema definition field
     */
    validateSchemaDefinition(schemaDefinition, errors) {
        if (schemaDefinition === undefined || schemaDefinition === null) {
            errors.push({
                field: 'schema_definition',
                message: 'Schema definition is required',
                value: schemaDefinition,
                code: 'REQUIRED_FIELD'
            });
            return;
        }
        if (typeof schemaDefinition !== 'object') {
            errors.push({
                field: 'schema_definition',
                message: 'Schema definition must be an object',
                value: schemaDefinition,
                code: 'INVALID_TYPE'
            });
            return;
        }
        if (Array.isArray(schemaDefinition)) {
            errors.push({
                field: 'schema_definition',
                message: 'Schema definition must be an object, not an array',
                value: schemaDefinition,
                code: 'INVALID_TYPE'
            });
            return;
        }
        // Check if object is empty
        if (Object.keys(schemaDefinition).length === 0) {
            errors.push({
                field: 'schema_definition',
                message: 'Schema definition cannot be an empty object',
                value: schemaDefinition,
                code: 'EMPTY_OBJECT'
            });
        }
    }
    /**
     * Validate metadata field
     */
    validateMetadata(metadata, errors) {
        if (metadata === undefined || metadata === null) {
            return; // Metadata is optional
        }
        if (typeof metadata !== 'object' || Array.isArray(metadata)) {
            errors.push({
                field: 'metadata',
                message: 'Metadata must be an object',
                value: metadata,
                code: 'INVALID_TYPE'
            });
            return;
        }
        const metadataObj = metadata;
        // Validate description
        if (metadataObj.description !== undefined && metadataObj.description !== null) {
            if (typeof metadataObj.description !== 'string') {
                errors.push({
                    field: 'metadata.description',
                    message: 'Metadata description must be a string',
                    value: metadataObj.description,
                    code: 'INVALID_TYPE'
                });
            }
            else if (metadataObj.description.length > 1000) {
                errors.push({
                    field: 'metadata.description',
                    message: 'Metadata description cannot exceed 1000 characters',
                    value: metadataObj.description,
                    code: 'MAX_LENGTH_EXCEEDED'
                });
            }
        }
        // Validate tags
        if (metadataObj.tags !== undefined) {
            if (!Array.isArray(metadataObj.tags)) {
                errors.push({
                    field: 'metadata.tags',
                    message: 'Metadata tags must be an array',
                    value: metadataObj.tags,
                    code: 'INVALID_TYPE'
                });
            }
            else {
                metadataObj.tags.forEach((tag, index) => {
                    if (typeof tag !== 'string') {
                        errors.push({
                            field: `metadata.tags[${index}]`,
                            message: 'Each tag must be a string',
                            value: tag,
                            code: 'INVALID_TYPE'
                        });
                    }
                    else if (tag.trim() === '') {
                        errors.push({
                            field: `metadata.tags[${index}]`,
                            message: 'Tags cannot be empty or whitespace only',
                            value: tag,
                            code: 'EMPTY_VALUE'
                        });
                    }
                    else if (tag.length > 50) {
                        errors.push({
                            field: `metadata.tags[${index}]`,
                            message: 'Each tag cannot exceed 50 characters',
                            value: tag,
                            code: 'MAX_LENGTH_EXCEEDED'
                        });
                    }
                });
                if (metadataObj.tags.length > 20) {
                    errors.push({
                        field: 'metadata.tags',
                        message: 'Cannot have more than 20 tags',
                        value: metadataObj.tags,
                        code: 'MAX_ITEMS_EXCEEDED'
                    });
                }
            }
        }
        // Validate author
        if (metadataObj.author !== undefined && metadataObj.author !== null) {
            if (typeof metadataObj.author !== 'string') {
                errors.push({
                    field: 'metadata.author',
                    message: 'Metadata author must be a string',
                    value: metadataObj.author,
                    code: 'INVALID_TYPE'
                });
            }
            else if (metadataObj.author.length > 100) {
                errors.push({
                    field: 'metadata.author',
                    message: 'Metadata author cannot exceed 100 characters',
                    value: metadataObj.author,
                    code: 'MAX_LENGTH_EXCEEDED'
                });
            }
        }
    }
    /**
     * Send detailed validation error response
     */
    sendValidationErrorResponse(res, validationErrors, errorId, timestamp) {
        const errorResponse = {
            error: 'Validation Error',
            message: `Request validation failed with ${validationErrors.length} error(s)`,
            details: {
                errors: validationErrors,
                errorId,
                timestamp
            }
        };
        res.status(400).json(errorResponse);
    }
    /**
     * Validate schema ID parameter
     */
    validateSchemaId(req, res, next) {
        const { id } = req.params;
        if (!id || typeof id !== 'string' || id.trim() === '') {
            const errorResponse = {
                error: 'Validation Error',
                message: 'Schema ID is required and must be a non-empty string'
            };
            res.status(400).json(errorResponse);
            return;
        }
        // Basic UUID format validation (optional but recommended)
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(id)) {
            const errorResponse = {
                error: 'Validation Error',
                message: 'Schema ID must be a valid UUID format'
            };
            res.status(400).json(errorResponse);
            return;
        }
        next();
    }
    /**
     * Validate update schema request body with detailed field-level feedback
     */
    validateUpdateSchema(req, res, next) {
        const validationErrors = [];
        const body = req.body;
        const errorId = this.generateErrorId();
        const timestamp = new Date().toISOString();
        // Log validation attempt
        this.logInfo('Validating update schema request', {
            errorId,
            timestamp,
            hasBody: !!body,
            bodyType: typeof body
        });
        // Check if body exists
        if (!body || typeof body !== 'object') {
            validationErrors.push({
                field: 'body',
                message: 'Request body is required and must be a valid JSON object',
                value: body,
                code: 'MISSING_BODY'
            });
            this.sendValidationErrorResponse(res, validationErrors, errorId, timestamp);
            return;
        }
        // Check if at least one field is provided for update
        const updateFields = ['name', 'version', 'schema_definition', 'metadata'];
        const providedFields = updateFields.filter(field => body[field] !== undefined);
        if (providedFields.length === 0) {
            validationErrors.push({
                field: 'body',
                message: 'At least one field must be provided for update (name, version, schema_definition, or metadata)',
                value: body,
                code: 'NO_UPDATE_FIELDS'
            });
        }
        // Validate optional fields (all fields are optional for updates)
        if (body.name !== undefined) {
            this.validateName(body.name, validationErrors);
        }
        if (body.version !== undefined) {
            this.validateVersion(body.version, validationErrors);
        }
        if (body.schema_definition !== undefined) {
            this.validateSchemaDefinition(body.schema_definition, validationErrors);
            // Check for JSON serialization issues
            try {
                JSON.stringify(body.schema_definition);
            }
            catch (error) {
                validationErrors.push({
                    field: 'schema_definition',
                    message: 'Schema definition must be serializable to JSON (no circular references)',
                    code: 'CIRCULAR_REFERENCE'
                });
            }
        }
        if (body.metadata !== undefined) {
            this.validateMetadata(body.metadata, validationErrors);
        }
        if (validationErrors.length > 0) {
            this.logError('Update schema validation failed', validationErrors, {
                errorId,
                timestamp,
                errorCount: validationErrors.length
            });
            this.sendValidationErrorResponse(res, validationErrors, errorId, timestamp);
            return;
        }
        this.logInfo('Update schema validation passed', {
            errorId,
            timestamp,
            providedFields
        });
        next();
    }
    /**
     * Generate unique error ID for tracking
     */
    generateErrorId() {
        return `val_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Enhanced logging with structured data
     */
    logInfo(message, data) {
        console.log(JSON.stringify({
            level: 'info',
            message,
            component: 'RequestValidator',
            ...data
        }));
    }
    /**
     * Enhanced error logging with structured data
     */
    logError(message, errors, data) {
        console.error(JSON.stringify({
            level: 'error',
            message,
            component: 'RequestValidator',
            validationErrors: errors,
            ...data
        }));
    }
}
exports.RequestValidator = RequestValidator;
//# sourceMappingURL=RequestValidator.js.map
import { BusinessObjectSchema } from '../models/BusinessObjectSchema';
import { ISchemaRepository } from '../repositories/SchemaRepository';
import { ConfigProcessor } from '../config/ConfigProcessor';
export interface CreateSchemaRequest {
    name: string;
    version: string;
    schema_definition: object;
    metadata?: {
        description?: string;
        tags?: string[];
        author?: string;
    };
}
export interface SchemaValidationResult {
    isValid: boolean;
    errors: string[];
}
export declare class SchemaValidationError extends Error {
    errors: string[];
    constructor(message: string, errors: string[]);
}
export declare class IntegrityCheckError extends Error {
    originalError?: any | undefined;
    constructor(message: string, originalError?: any | undefined);
}
export declare class SchemaService {
    private repository;
    private configProcessor;
    constructor(repository?: ISchemaRepository, configProcessor?: ConfigProcessor);
    /**
     * Create a new schema with validation and integrity checks
     */
    createSchema(request: CreateSchemaRequest): Promise<BusinessObjectSchema>;
    /**
     * Retrieve a schema by ID with integrity verification
     */
    getSchemaById(id: string): Promise<BusinessObjectSchema | null>;
    /**
     * Update an existing schema with validation
     */
    updateSchema(id: string, updates: Partial<CreateSchemaRequest>): Promise<BusinessObjectSchema | null>;
    /**
     * Delete a schema by ID
     */
    deleteSchema(id: string): Promise<boolean>;
    /**
     * Get all schemas
     */
    getAllSchemas(): Promise<BusinessObjectSchema[]>;
    /**
     * Validate schema request format and structure
     */
    private validateSchemaRequest;
    /**
     * Validate that runtime behavior matches generated backend interfaces
     */
    private validateInterfaceConsistency;
    /**
     * Perform integrity checks on schema definition data
     */
    private performIntegrityCheck;
    /**
     * Verify that stored data matches what was intended to be stored
     */
    private verifyStorageIntegrity;
    /**
     * Deep equality check for objects
     */
    private deepEqual;
    /**
     * Check for circular references in an object
     */
    private checkForCircularReferences;
}
//# sourceMappingURL=SchemaService.d.ts.map
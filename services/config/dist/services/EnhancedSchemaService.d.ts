import { SchemaService } from './SchemaService';
import { DatabaseConnection } from '../database/DatabaseConnection';
import { BusinessObjectSchema } from '../models/BusinessObjectSchema';
import { CreateSchemaRequest } from '../models/ApiModels';
export interface SchemaCreationOptions {
    createTable?: boolean;
    insertSampleData?: boolean;
}
export declare class EnhancedSchemaService extends SchemaService {
    private dynamicTableService;
    constructor(schemaRepository: any, configProcessor: any, db: DatabaseConnection);
    /**
     * Create schema with optional table creation
     */
    createSchemaWithTable(request: CreateSchemaRequest, options?: SchemaCreationOptions): Promise<BusinessObjectSchema>;
    /**
     * Insert data into schema-based table
     */
    insertSchemaData(schemaName: string, data: Record<string, any>): Promise<string>;
    /**
     * Query data from schema-based table
     */
    querySchemaData(schemaName: string, filters?: Record<string, any>): Promise<any[]>;
    /**
     * Check if table exists for schema
     */
    hasTable(schemaName: string): Promise<boolean>;
    /**
     * Create table for existing schema
     */
    createTableForExistingSchema(schemaId: string): Promise<void>;
    /**
     * Drop table for schema (careful!)
     */
    dropSchemaTable(schemaName: string): Promise<void>;
    /**
     * Insert sample data based on schema definition
     */
    private insertSampleData;
    /**
     * Generate sample values based on property type
     */
    private generateSampleValue;
}
//# sourceMappingURL=EnhancedSchemaService.d.ts.map
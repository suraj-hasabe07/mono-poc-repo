import { DatabaseConnection } from '../database/DatabaseConnection';
export interface SchemaProperty {
    type: string;
    format?: string;
    maxLength?: number;
    minimum?: number;
    maximum?: number;
}
export interface JsonSchema {
    type: string;
    properties: Record<string, SchemaProperty>;
    required?: string[];
}
export declare class DynamicTableService {
    private db;
    constructor(db: DatabaseConnection);
    /**
     * Create a database table based on JSON schema definition
     */
    createTableFromSchema(schemaName: string, schemaDefinition: JsonSchema): Promise<void>;
    /**
     * Generate SQL column definitions from JSON schema properties
     */
    private generateColumns;
    /**
     * Map JSON Schema types to PostgreSQL types
     */
    private mapJsonTypeToSql;
    /**
     * Create indexes for better query performance
     */
    private createIndexes;
    /**
     * Insert data into dynamically created table
     */
    insertData(tableName: string, data: Record<string, any>): Promise<string>;
    /**
     * Query data from dynamically created table
     */
    queryData(tableName: string, filters?: Record<string, any>): Promise<any[]>;
    /**
     * Check if table exists for a schema
     */
    tableExists(schemaName: string): Promise<boolean>;
    /**
     * Drop table for a schema (careful!)
     */
    dropTable(schemaName: string): Promise<void>;
    /**
     * Sanitize table name to prevent SQL injection
     */
    private sanitizeTableName;
    /**
     * Sanitize column name to prevent SQL injection
     */
    private sanitizeColumnName;
}
//# sourceMappingURL=DynamicTableService.d.ts.map
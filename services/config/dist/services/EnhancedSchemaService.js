"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnhancedSchemaService = void 0;
const SchemaService_1 = require("./SchemaService");
const DynamicTableService_1 = require("./DynamicTableService");
class EnhancedSchemaService extends SchemaService_1.SchemaService {
    constructor(schemaRepository, configProcessor, db) {
        super(schemaRepository, configProcessor);
        this.dynamicTableService = new DynamicTableService_1.DynamicTableService(db);
    }
    /**
     * Create schema with optional table creation
     */
    async createSchemaWithTable(request, options = {}) {
        // First create the schema record (existing functionality)
        const schema = await this.createSchema(request);
        // Optionally create database table based on schema
        if (options.createTable) {
            try {
                await this.dynamicTableService.createTableFromSchema(request.name, request.schema_definition);
                console.log(`✅ Table created for schema: ${request.name}`);
                // Optionally insert sample data
                if (options.insertSampleData) {
                    await this.insertSampleData(request.name, request.schema_definition);
                }
            }
            catch (error) {
                console.error(`❌ Failed to create table for schema ${request.name}:`, error);
                // Note: We don't throw here to avoid rolling back schema creation
                // The schema is still valid even if table creation fails
            }
        }
        return schema;
    }
    /**
     * Insert data into schema-based table
     */
    async insertSchemaData(schemaName, data) {
        const tableExists = await this.dynamicTableService.tableExists(schemaName);
        if (!tableExists) {
            throw new Error(`Table for schema '${schemaName}' does not exist. Create the schema with createTable: true first.`);
        }
        return await this.dynamicTableService.insertData(schemaName, data);
    }
    /**
     * Query data from schema-based table
     */
    async querySchemaData(schemaName, filters) {
        const tableExists = await this.dynamicTableService.tableExists(schemaName);
        if (!tableExists) {
            throw new Error(`Table for schema '${schemaName}' does not exist.`);
        }
        return await this.dynamicTableService.queryData(schemaName, filters);
    }
    /**
     * Check if table exists for schema
     */
    async hasTable(schemaName) {
        return await this.dynamicTableService.tableExists(schemaName);
    }
    /**
     * Create table for existing schema
     */
    async createTableForExistingSchema(schemaId) {
        const schema = await this.getSchemaById(schemaId);
        if (!schema) {
            throw new Error(`Schema with ID ${schemaId} not found`);
        }
        await this.dynamicTableService.createTableFromSchema(schema.name, schema.schema_definition);
    }
    /**
     * Drop table for schema (careful!)
     */
    async dropSchemaTable(schemaName) {
        return await this.dynamicTableService.dropTable(schemaName);
    }
    /**
     * Insert sample data based on schema definition
     */
    async insertSampleData(schemaName, schemaDefinition) {
        if (schemaDefinition.type !== 'object' || !schemaDefinition.properties) {
            return;
        }
        const sampleData = {};
        // Generate sample data based on schema properties
        for (const [propertyName, property] of Object.entries(schemaDefinition.properties)) {
            sampleData[propertyName] = this.generateSampleValue(property);
        }
        try {
            const id = await this.dynamicTableService.insertData(schemaName, sampleData);
            console.log(`✅ Sample data inserted into ${schemaName} table with ID: ${id}`);
        }
        catch (error) {
            console.error(`❌ Failed to insert sample data:`, error);
        }
    }
    /**
     * Generate sample values based on property type
     */
    generateSampleValue(property) {
        switch (property.type) {
            case 'string':
                if (property.format === 'email')
                    return 'sample@example.com';
                if (property.format === 'date-time')
                    return new Date().toISOString();
                if (property.format === 'date')
                    return new Date().toISOString().split('T')[0];
                return 'Sample Text';
            case 'number':
                return 42.5;
            case 'integer':
                return 42;
            case 'boolean':
                return true;
            case 'array':
                return ['sample', 'array'];
            case 'object':
                return { sample: 'object' };
            default:
                return 'sample value';
        }
    }
}
exports.EnhancedSchemaService = EnhancedSchemaService;
//# sourceMappingURL=EnhancedSchemaService.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SimpleEnhancedController = void 0;
const DatabaseConnection_1 = require("../../database/DatabaseConnection");
const DynamicTableService_1 = require("../../services/DynamicTableService");
class SimpleEnhancedController {
    constructor() {
        // Initialize database connection
        const dbConfig = DatabaseConnection_1.DatabaseConnection.getConfigFromEnvironment();
        const db = DatabaseConnection_1.DatabaseConnection.getInstance(dbConfig);
        this.dynamicTableService = new DynamicTableService_1.DynamicTableService(db);
    }
    /**
     * Insert data into schema table
     * POST /schemas/:name/data
     */
    async insertSchemaData(req, res) {
        try {
            const schemaName = req.params.name;
            const data = req.body;
            console.log(`Attempting to insert data into ${schemaName} table:`, data);
            // Check if table exists
            const tableExists = await this.dynamicTableService.tableExists(schemaName);
            if (!tableExists) {
                console.log(`Table for schema '${schemaName}' does not exist`);
                res.status(404).json({
                    error: 'Not Found',
                    message: `Table for schema '${schemaName}' does not exist. Create the schema with createTable=true first.`
                });
                return;
            }
            console.log(`Table exists for ${schemaName}, inserting data...`);
            const recordId = await this.dynamicTableService.insertData(schemaName, data);
            res.status(201).json({
                success: true,
                data: {
                    id: recordId,
                    schemaName,
                    insertedData: data
                },
                message: `Data inserted into ${schemaName} table`
            });
        }
        catch (error) {
            console.error('Data insertion failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: `Failed to insert data: ${error instanceof Error ? error.message : 'Unknown error'}`,
                details: error instanceof Error ? error.stack : undefined
            });
        }
    }
    /**
     * Query data from schema table
     * GET /schemas/:name/data
     */
    async querySchemaData(req, res) {
        try {
            const schemaName = req.params.name;
            const filters = req.query;
            console.log(`Querying data from ${schemaName} table with filters:`, filters);
            // Remove non-filter query params
            delete filters.limit;
            delete filters.offset;
            // Check if table exists
            const tableExists = await this.dynamicTableService.tableExists(schemaName);
            if (!tableExists) {
                res.status(404).json({
                    error: 'Not Found',
                    message: `Table for schema '${schemaName}' does not exist.`
                });
                return;
            }
            const data = await this.dynamicTableService.queryData(schemaName, filters);
            res.json({
                success: true,
                data,
                count: data.length,
                schemaName
            });
        }
        catch (error) {
            console.error('Data query failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: `Failed to query data: ${error instanceof Error ? error.message : 'Unknown error'}`,
                details: error instanceof Error ? error.stack : undefined
            });
        }
    }
    /**
     * Check if schema has associated table
     * GET /schemas/:name/table/status
     */
    async getTableStatus(req, res) {
        try {
            const schemaName = req.params.name;
            const hasTable = await this.dynamicTableService.tableExists(schemaName);
            res.json({
                success: true,
                data: {
                    schemaName,
                    hasTable,
                    tableName: hasTable ? schemaName.toLowerCase().replace(/[^a-z0-9_]/g, '_') : null
                }
            });
        }
        catch (error) {
            console.error('Table status check failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: `Failed to check table status: ${error instanceof Error ? error.message : 'Unknown error'}`
            });
        }
    }
    /**
     * Create schema with table
     * POST /schemas?createTable=true
     */
    async createSchemaWithTable(req, res) {
        try {
            const schemaData = req.body;
            const createTable = req.query.createTable === 'true';
            const insertSampleData = req.query.insertSampleData === 'true';
            console.log(`Creating schema with table creation: ${createTable}`);
            if (!createTable) {
                res.status(400).json({
                    error: 'Bad Request',
                    message: 'This endpoint requires createTable=true parameter'
                });
                return;
            }
            // Create the table
            await this.dynamicTableService.createTableFromSchema(schemaData.name, schemaData.schema_definition);
            console.log(`✅ Table created for schema: ${schemaData.name}`);
            // Insert sample data if requested
            if (insertSampleData) {
                const sampleData = this.generateSampleData(schemaData.schema_definition);
                const sampleId = await this.dynamicTableService.insertData(schemaData.name, sampleData);
                console.log(`✅ Sample data inserted with ID: ${sampleId}`);
            }
            res.status(201).json({
                success: true,
                data: {
                    name: schemaData.name,
                    version: schemaData.version,
                    schema_definition: schemaData.schema_definition,
                    metadata: schemaData.metadata
                },
                tableCreated: true,
                message: `Schema created and table '${schemaData.name}' is ready for data`
            });
        }
        catch (error) {
            console.error('Enhanced schema creation failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: `Failed to create schema with table: ${error instanceof Error ? error.message : 'Unknown error'}`,
                details: error instanceof Error ? error.stack : undefined
            });
        }
    }
    /**
     * Generate sample data based on schema definition
     */
    generateSampleData(schemaDefinition) {
        if (schemaDefinition.type !== 'object' || !schemaDefinition.properties) {
            return {};
        }
        const sampleData = {};
        for (const [propertyName, property] of Object.entries(schemaDefinition.properties)) {
            sampleData[propertyName] = this.generateSampleValue(property);
        }
        return sampleData;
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
exports.SimpleEnhancedController = SimpleEnhancedController;
//# sourceMappingURL=SimpleEnhancedController.js.map
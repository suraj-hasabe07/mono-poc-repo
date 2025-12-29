"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EnhancedSchemaController = void 0;
class EnhancedSchemaController {
    constructor(enhancedSchemaService) {
        this.enhancedSchemaService = enhancedSchemaService;
    }
    /**
     * Create schema with optional table creation
     * POST /schemas?createTable=true&insertSampleData=true
     */
    async createSchemaWithTable(req, res) {
        try {
            const createTable = req.query.createTable === 'true';
            const insertSampleData = req.query.insertSampleData === 'true';
            const schema = await this.enhancedSchemaService.createSchemaWithTable(req.body, { createTable, insertSampleData });
            const hasTable = createTable ? await this.enhancedSchemaService.hasTable(req.body.name) : false;
            res.status(201).json({
                success: true,
                data: schema,
                tableCreated: hasTable,
                message: hasTable ?
                    `Schema created and table '${req.body.name}' is ready for data` :
                    'Schema created (no table created)'
            });
        }
        catch (error) {
            console.error('Enhanced schema creation failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to create schema with table'
            });
        }
    }
    /**
     * Insert data into schema table
     * POST /schemas/:name/data
     */
    async insertSchemaData(req, res) {
        try {
            const schemaName = req.params.name;
            const data = req.body;
            const recordId = await this.enhancedSchemaService.insertSchemaData(schemaName, data);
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
            if (error instanceof Error && error.message.includes('does not exist')) {
                res.status(404).json({
                    error: 'Not Found',
                    message: error.message
                });
            }
            else {
                res.status(500).json({
                    error: 'Internal Server Error',
                    message: 'Failed to insert data'
                });
            }
        }
    }
    /**
     * Query data from schema table
     * GET /schemas/:name/data?field=value
     */
    async querySchemaData(req, res) {
        try {
            const schemaName = req.params.name;
            const filters = req.query;
            // Remove non-filter query params
            delete filters.limit;
            delete filters.offset;
            const data = await this.enhancedSchemaService.querySchemaData(schemaName, filters);
            res.json({
                success: true,
                data,
                count: data.length,
                schemaName
            });
        }
        catch (error) {
            console.error('Data query failed:', error);
            if (error instanceof Error && error.message.includes('does not exist')) {
                res.status(404).json({
                    error: 'Not Found',
                    message: error.message
                });
            }
            else {
                res.status(500).json({
                    error: 'Internal Server Error',
                    message: 'Failed to query data'
                });
            }
        }
    }
    /**
     * Check if schema has associated table
     * GET /schemas/:name/table/status
     */
    async getTableStatus(req, res) {
        try {
            const schemaName = req.params.name;
            const hasTable = await this.enhancedSchemaService.hasTable(schemaName);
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
                message: 'Failed to check table status'
            });
        }
    }
    /**
     * Create table for existing schema
     * POST /schemas/:id/table
     */
    async createTableForSchema(req, res) {
        try {
            const schemaId = req.params.id;
            await this.enhancedSchemaService.createTableForExistingSchema(schemaId);
            res.json({
                success: true,
                message: `Table created for schema ${schemaId}`
            });
        }
        catch (error) {
            console.error('Table creation failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to create table for schema'
            });
        }
    }
    /**
     * Drop table for schema (dangerous!)
     * DELETE /schemas/:name/table
     */
    async dropSchemaTable(req, res) {
        try {
            const schemaName = req.params.name;
            // Safety check - require confirmation
            if (req.query.confirm !== 'true') {
                res.status(400).json({
                    error: 'Bad Request',
                    message: 'Table deletion requires confirmation. Add ?confirm=true to the request.'
                });
                return;
            }
            await this.enhancedSchemaService.dropSchemaTable(schemaName);
            res.json({
                success: true,
                message: `Table for schema '${schemaName}' has been dropped`
            });
        }
        catch (error) {
            console.error('Table drop failed:', error);
            res.status(500).json({
                error: 'Internal Server Error',
                message: 'Failed to drop table'
            });
        }
    }
}
exports.EnhancedSchemaController = EnhancedSchemaController;
//# sourceMappingURL=EnhancedSchemaController.js.map
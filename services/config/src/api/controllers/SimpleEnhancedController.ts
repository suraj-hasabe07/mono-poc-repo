import { Request, Response } from 'express';
import { DatabaseConnection } from '../../database/DatabaseConnection';
import { DynamicTableService } from '../../services/DynamicTableService';
import { SchemaService } from '../../services/SchemaService';

export class SimpleEnhancedController {
  private dynamicTableService: DynamicTableService;
  private schemaService: SchemaService;

  constructor() {
    // Initialize database connection
    const dbConfig = DatabaseConnection.getConfigFromEnvironment();
    const db = DatabaseConnection.getInstance(dbConfig);
    this.dynamicTableService = new DynamicTableService(db);
    this.schemaService = new SchemaService();
  }

  /**
   * Create schema with optional table creation
   * POST /schemas?createTable=true&insertSampleData=true
   */
  async createSchemaWithTable(req: Request, res: Response): Promise<void> {
    try {
      const schemaData = req.body;
      const createTable = req.query.createTable === 'true';
      const insertSampleData = req.query.insertSampleData === 'true';

      console.log(`Creating schema with table creation: ${createTable}`);

      // First create the schema in the database
      const createdSchema = await this.schemaService.createSchema(schemaData);

      // Create the table if requested
      if (createTable) {
        await this.dynamicTableService.createTableFromSchema(
          schemaData.name,
          schemaData.schema_definition
        );
        console.log(`✅ Table created for schema: ${schemaData.name}`);

        // Insert sample data if requested
        if (insertSampleData) {
          const sampleData = this.generateSampleData(schemaData.schema_definition);
          const sampleId = await this.dynamicTableService.insertData(schemaData.name, sampleData);
          console.log(`✅ Sample data inserted with ID: ${sampleId}`);
        }
      }

      res.status(201).json({
        success: true,
        data: createdSchema,
        tableCreated: createTable,
        sampleDataInserted: createTable && insertSampleData,
        message: createTable 
          ? `Schema created and table '${schemaData.name}' is ready for data`
          : 'Schema created successfully'
      });

    } catch (error) {
      console.error('Enhanced schema creation failed:', error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to create schema: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Update schema and optionally update table structure
   * PUT /schemas/:name?updateTable=true
   */
  async updateSchema(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const schemaData = req.body;
      const updateTable = req.query.updateTable === 'true';

      console.log(`Updating schema '${schemaName}' with table update: ${updateTable}`);

      // Update the schema in the database
      const updatedSchema = await this.schemaService.updateSchemaByName(schemaName, schemaData);

      if (!updatedSchema) {
        res.status(404).json({
          error: 'Not Found',
          message: `Schema '${schemaName}' not found`
        });
        return;
      }

      // Update the table structure if requested and table exists
      if (updateTable) {
        const tableExists = await this.dynamicTableService.tableExists(schemaName);
        
        if (tableExists) {
          await this.dynamicTableService.updateTableFromSchema(
            schemaName,
            schemaData.schema_definition
          );
          console.log(`✅ Table structure updated for schema: ${schemaName}`);
        } else {
          console.log(`⚠️ Table does not exist for schema '${schemaName}', skipping table update`);
        }
      }

      res.json({
        success: true,
        data: updatedSchema,
        tableUpdated: updateTable,
        message: updateTable 
          ? `Schema and table structure updated for '${schemaName}'`
          : `Schema '${schemaName}' updated successfully`
      });

    } catch (error) {
      console.error('Schema update failed:', error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to update schema: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Get schema by name
   * GET /schemas/:name
   */
  async getSchema(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const includeTableInfo = req.query.includeTableInfo === 'true';

      const schema = await this.schemaService.getSchemaByName(schemaName);

      if (!schema) {
        res.status(404).json({
          error: 'Not Found',
          message: `Schema '${schemaName}' not found`
        });
        return;
      }

      let tableInfo = null;
      if (includeTableInfo) {
        const hasTable = await this.dynamicTableService.tableExists(schemaName);
        if (hasTable) {
          const tableSchema = await this.dynamicTableService.getTableSchema(schemaName);
          tableInfo = {
            hasTable: true,
            columns: tableSchema,
            tableName: schemaName.toLowerCase().replace(/[^a-z0-9_]/g, '_')
          };
        } else {
          tableInfo = { hasTable: false };
        }
      }

      res.json({
        success: true,
        data: schema,
        tableInfo,
        message: `Schema '${schemaName}' retrieved successfully`
      });

    } catch (error) {
      console.error('Schema retrieval failed:', error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to retrieve schema: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }
  }

  /**
   * Delete schema and optionally drop table
   * DELETE /schemas/:name?dropTable=true
   */
  async deleteSchema(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const dropTable = req.query.dropTable === 'true';

      console.log(`Deleting schema '${schemaName}' with table drop: ${dropTable}`);

      // Check if schema exists
      const schema = await this.schemaService.getSchemaByName(schemaName);
      if (!schema) {
        res.status(404).json({
          error: 'Not Found',
          message: `Schema '${schemaName}' not found`
        });
        return;
      }

      // Drop the table if requested and it exists
      if (dropTable) {
        const tableExists = await this.dynamicTableService.tableExists(schemaName);
        if (tableExists) {
          await this.dynamicTableService.dropTable(schemaName);
          console.log(`✅ Table dropped for schema: ${schemaName}`);
        }
      }

      // Delete the schema from the database
      const deleted = await this.schemaService.deleteSchemaByName(schemaName);

      if (!deleted) {
        res.status(404).json({
          error: 'Not Found',
          message: `Schema '${schemaName}' not found`
        });
        return;
      }

      res.json({
        success: true,
        data: { schemaName },
        tableDropped: dropTable,
        message: dropTable 
          ? `Schema and table deleted for '${schemaName}'`
          : `Schema '${schemaName}' deleted successfully`
      });

    } catch (error) {
      console.error('Schema deletion failed:', error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to delete schema: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Insert data into schema table
   * POST /schemas/:name/data
   */
  async insertSchemaData(req: Request, res: Response): Promise<void> {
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

    } catch (error) {
      console.error('Data insertion failed:', error);
      
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to insert data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Update data in schema table
   * PUT /schemas/:name/data/:id
   */
  async updateSchemaData(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const recordId = req.params.id;
      const data = req.body;

      console.log(`Updating data in ${schemaName} table for ID ${recordId}:`, data);

      // Check if table exists
      const tableExists = await this.dynamicTableService.tableExists(schemaName);
      
      if (!tableExists) {
        res.status(404).json({
          error: 'Not Found',
          message: `Table for schema '${schemaName}' does not exist.`
        });
        return;
      }

      const updated = await this.dynamicTableService.updateData(schemaName, recordId, data);

      if (!updated) {
        res.status(404).json({
          error: 'Not Found',
          message: `Record with ID '${recordId}' not found in ${schemaName} table`
        });
        return;
      }

      // Get the updated record
      const updatedRecord = await this.dynamicTableService.getDataById(schemaName, recordId);

      res.json({
        success: true,
        data: {
          id: recordId,
          schemaName,
          updatedData: updatedRecord
        },
        message: `Data updated in ${schemaName} table`
      });

    } catch (error) {
      console.error('Data update failed:', error);
      
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to update data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Delete data from schema table
   * DELETE /schemas/:name/data/:id
   */
  async deleteSchemaData(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const recordId = req.params.id;

      console.log(`Deleting data from ${schemaName} table for ID ${recordId}`);

      // Check if table exists
      const tableExists = await this.dynamicTableService.tableExists(schemaName);
      
      if (!tableExists) {
        res.status(404).json({
          error: 'Not Found',
          message: `Table for schema '${schemaName}' does not exist.`
        });
        return;
      }

      const deleted = await this.dynamicTableService.deleteData(schemaName, recordId);

      if (!deleted) {
        res.status(404).json({
          error: 'Not Found',
          message: `Record with ID '${recordId}' not found in ${schemaName} table`
        });
        return;
      }

      res.json({
        success: true,
        data: {
          id: recordId,
          schemaName
        },
        message: `Data deleted from ${schemaName} table`
      });

    } catch (error) {
      console.error('Data deletion failed:', error);
      
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to delete data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Get single record by ID
   * GET /schemas/:name/data/:id
   */
  async getSchemaDataById(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const recordId = req.params.id;

      console.log(`Getting data from ${schemaName} table for ID ${recordId}`);

      // Check if table exists
      const tableExists = await this.dynamicTableService.tableExists(schemaName);
      
      if (!tableExists) {
        res.status(404).json({
          error: 'Not Found',
          message: `Table for schema '${schemaName}' does not exist.`
        });
        return;
      }

      const record = await this.dynamicTableService.getDataById(schemaName, recordId);

      if (!record) {
        res.status(404).json({
          error: 'Not Found',
          message: `Record with ID '${recordId}' not found in ${schemaName} table`
        });
        return;
      }

      res.json({
        success: true,
        data: record,
        schemaName,
        message: `Record retrieved from ${schemaName} table`
      });

    } catch (error) {
      console.error('Data retrieval failed:', error);
      
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to retrieve data: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error instanceof Error ? error.stack : undefined
      });
    }
  }

  /**
   * Query data from schema table
   * GET /schemas/:name/data
   */
  async querySchemaData(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const filters = req.query as Record<string, any>;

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

    } catch (error) {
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
  async getTableStatus(req: Request, res: Response): Promise<void> {
    try {
      const schemaName = req.params.name;
      const hasTable = await this.dynamicTableService.tableExists(schemaName);

      let tableInfo = null;
      if (hasTable) {
        const tableSchema = await this.dynamicTableService.getTableSchema(schemaName);
        tableInfo = {
          columns: tableSchema,
          tableName: schemaName.toLowerCase().replace(/[^a-z0-9_]/g, '_')
        };
      }

      res.json({
        success: true,
        data: {
          schemaName,
          hasTable,
          tableInfo
        }
      });

    } catch (error) {
      console.error('Table status check failed:', error);
      res.status(500).json({
        error: 'Internal Server Error',
        message: `Failed to check table status: ${error instanceof Error ? error.message : 'Unknown error'}`
      });
    }
  }

  /**
   * Generate sample data based on schema definition
   */
  private generateSampleData(schemaDefinition: any): Record<string, any> {
    if (schemaDefinition.type !== 'object' || !schemaDefinition.properties) {
      return {};
    }

    const sampleData: Record<string, any> = {};

    for (const [propertyName, property] of Object.entries(schemaDefinition.properties) as [string, any][]) {
      sampleData[propertyName] = this.generateSampleValue(property);
    }

    return sampleData;
  }

  /**
   * Generate sample values based on property type
   */
  private generateSampleValue(property: any): any {
    switch (property.type) {
      case 'string':
        if (property.format === 'email') return 'sample@example.com';
        if (property.format === 'date-time') return new Date().toISOString();
        if (property.format === 'date') return new Date().toISOString().split('T')[0];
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
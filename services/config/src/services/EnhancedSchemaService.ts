import { SchemaService } from './SchemaService';
import { DynamicTableService } from './DynamicTableService';
import { DatabaseConnection } from '../database/DatabaseConnection';
import { BusinessObjectSchema } from '../models/BusinessObjectSchema';
import { CreateSchemaRequest } from '../models/ApiModels';

export interface SchemaCreationOptions {
  createTable?: boolean;
  insertSampleData?: boolean;
}

export class EnhancedSchemaService extends SchemaService {
  private dynamicTableService: DynamicTableService;

  constructor(
    schemaRepository: any,
    configProcessor: any,
    db: DatabaseConnection
  ) {
    super(schemaRepository, configProcessor);
    this.dynamicTableService = new DynamicTableService(db);
  }

  /**
   * Create schema with optional table creation
   */
  async createSchemaWithTable(
    request: CreateSchemaRequest, 
    options: SchemaCreationOptions = {}
  ): Promise<BusinessObjectSchema> {
    
    // First create the schema record (existing functionality)
    const schema = await this.createSchema(request);

    // Optionally create database table based on schema
    if (options.createTable) {
      try {
        await this.dynamicTableService.createTableFromSchema(
          request.name,
          request.schema_definition as any
        );

        console.log(`✅ Table created for schema: ${request.name}`);

        // Optionally insert sample data
        if (options.insertSampleData) {
          await this.insertSampleData(request.name, request.schema_definition as any);
        }

      } catch (error) {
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
  async insertSchemaData(schemaName: string, data: Record<string, any>): Promise<string> {
    const tableExists = await this.dynamicTableService.tableExists(schemaName);
    
    if (!tableExists) {
      throw new Error(`Table for schema '${schemaName}' does not exist. Create the schema with createTable: true first.`);
    }

    return await this.dynamicTableService.insertData(schemaName, data);
  }

  /**
   * Query data from schema-based table
   */
  async querySchemaData(schemaName: string, filters?: Record<string, any>): Promise<any[]> {
    const tableExists = await this.dynamicTableService.tableExists(schemaName);
    
    if (!tableExists) {
      throw new Error(`Table for schema '${schemaName}' does not exist.`);
    }

    return await this.dynamicTableService.queryData(schemaName, filters);
  }

  /**
   * Check if table exists for schema
   */
  async hasTable(schemaName: string): Promise<boolean> {
    return await this.dynamicTableService.tableExists(schemaName);
  }

  /**
   * Create table for existing schema
   */
  async createTableForExistingSchema(schemaId: string): Promise<void> {
    const schema = await this.getSchemaById(schemaId);
    
    if (!schema) {
      throw new Error(`Schema with ID ${schemaId} not found`);
    }
    
    await this.dynamicTableService.createTableFromSchema(
      schema.name,
      schema.schema_definition as any
    );
  }

  /**
   * Drop table for schema (careful!)
   */
  async dropSchemaTable(schemaName: string): Promise<void> {
    return await this.dynamicTableService.dropTable(schemaName);
  }

  /**
   * Insert sample data based on schema definition
   */
  private async insertSampleData(schemaName: string, schemaDefinition: any): Promise<void> {
    if (schemaDefinition.type !== 'object' || !schemaDefinition.properties) {
      return;
    }

    const sampleData: Record<string, any> = {};

    // Generate sample data based on schema properties
    for (const [propertyName, property] of Object.entries(schemaDefinition.properties) as [string, any][]) {
      sampleData[propertyName] = this.generateSampleValue(property);
    }

    try {
      const id = await this.dynamicTableService.insertData(schemaName, sampleData);
      console.log(`✅ Sample data inserted into ${schemaName} table with ID: ${id}`);
    } catch (error) {
      console.error(`❌ Failed to insert sample data:`, error);
    }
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
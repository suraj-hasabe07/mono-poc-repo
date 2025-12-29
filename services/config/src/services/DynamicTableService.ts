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

export interface TableColumn {
  column_name: string;
  data_type: string;
  is_nullable: string;
  column_default: string | null;
}

export class DynamicTableService {
  private db: DatabaseConnection;

  constructor(db: DatabaseConnection) {
    this.db = db;
  }

  /**
   * Create a database table based on JSON schema definition
   */
  async createTableFromSchema(schemaName: string, schemaDefinition: JsonSchema): Promise<void> {
    if (schemaDefinition.type !== 'object' || !schemaDefinition.properties) {
      throw new Error('Schema must be an object type with properties to create a table');
    }

    const tableName = this.sanitizeTableName(schemaName);
    const columns = this.generateColumns(schemaDefinition);
    
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS ${tableName} (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        ${columns.join(',\n        ')},
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;

    await this.db.query(createTableSQL);
    
    // Create indexes for commonly queried fields
    await this.createIndexes(tableName, schemaDefinition);
    
    console.log(`Table '${tableName}' created successfully`);
  }

  /**
   * Update table structure based on schema changes
   */
  async updateTableFromSchema(schemaName: string, newSchemaDefinition: JsonSchema): Promise<void> {
    if (newSchemaDefinition.type !== 'object' || !newSchemaDefinition.properties) {
      throw new Error('Schema must be an object type with properties to update a table');
    }

    const tableName = this.sanitizeTableName(schemaName);
    
    // Check if table exists
    const exists = await this.tableExists(schemaName);
    if (!exists) {
      throw new Error(`Table for schema '${schemaName}' does not exist. Create it first.`);
    }

    // Get current table structure
    const currentColumns = await this.getTableColumns(tableName);
    const currentColumnMap = new Map(currentColumns.map(col => [col.column_name, col]));

    // Generate new column definitions
    const newColumns = this.generateColumnMap(newSchemaDefinition);

    // Plan alterations
    const alterations: string[] = [];

    // Add new columns
    for (const [columnName, columnDef] of newColumns) {
      if (!currentColumnMap.has(columnName) && columnName !== 'id' && columnName !== 'created_at' && columnName !== 'updated_at') {
        alterations.push(`ADD COLUMN ${columnDef}`);
      }
    }

    // Modify existing columns (type changes, nullable changes)
    for (const [columnName, columnDef] of newColumns) {
      const currentCol = currentColumnMap.get(columnName);
      if (currentCol && columnName !== 'id' && columnName !== 'created_at' && columnName !== 'updated_at') {
        const newType = this.extractTypeFromColumnDef(columnDef);
        const newNullable = columnDef.includes('NOT NULL') ? 'NO' : 'YES';
        
        // Check if type needs to be changed
        if (!this.isCompatibleType(currentCol.data_type, newType)) {
          alterations.push(`ALTER COLUMN ${columnName} TYPE ${newType} USING ${columnName}::${newType}`);
        }
        
        // Check if nullable constraint needs to be changed
        if (currentCol.is_nullable !== newNullable) {
          if (newNullable === 'NO') {
            alterations.push(`ALTER COLUMN ${columnName} SET NOT NULL`);
          } else {
            alterations.push(`ALTER COLUMN ${columnName} DROP NOT NULL`);
          }
        }
      }
    }

    // Drop columns that are no longer in the schema (optional - commented out for safety)
    // for (const [columnName] of currentColumnMap) {
    //   if (!newColumns.has(columnName) && columnName !== 'id' && columnName !== 'created_at' && columnName !== 'updated_at') {
    //     alterations.push(`DROP COLUMN ${columnName}`);
    //   }
    // }

    // Execute alterations
    if (alterations.length > 0) {
      const alterSQL = `ALTER TABLE ${tableName} ${alterations.join(', ')};`;
      await this.db.query(alterSQL);
      console.log(`Table '${tableName}' updated with ${alterations.length} changes`);
    } else {
      console.log(`Table '${tableName}' is already up to date`);
    }

    // Update indexes
    await this.updateIndexes(tableName, newSchemaDefinition);
  }

  /**
   * Get current table columns
   */
  private async getTableColumns(tableName: string): Promise<TableColumn[]> {
    const result = await this.db.query(`
      SELECT column_name, data_type, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = $1
      ORDER BY ordinal_position
    `, [tableName]);

    return result.rows;
  }

  /**
   * Generate column map for easier comparison
   */
  private generateColumnMap(schema: JsonSchema): Map<string, string> {
    const columnMap = new Map<string, string>();

    for (const [propertyName, property] of Object.entries(schema.properties)) {
      const columnName = this.sanitizeColumnName(propertyName);
      const sqlType = this.mapJsonTypeToSql(property);
      const nullable = schema.required?.includes(propertyName) ? 'NOT NULL' : 'NULL';
      
      columnMap.set(columnName, `${columnName} ${sqlType} ${nullable}`);
    }

    return columnMap;
  }

  /**
   * Extract SQL type from column definition
   */
  private extractTypeFromColumnDef(columnDef: string): string {
    const parts = columnDef.split(' ');
    return parts[1]; // Second part is the type
  }

  /**
   * Check if two SQL types are compatible
   */
  private isCompatibleType(currentType: string, newType: string): boolean {
    // Normalize types for comparison
    const normalize = (type: string) => type.toLowerCase().replace(/\(\d+\)/, '');
    
    const current = normalize(currentType);
    const target = normalize(newType);
    
    // Same type
    if (current === target) return true;
    
    // Compatible type mappings
    const compatibleTypes: Record<string, string[]> = {
      'text': ['varchar', 'character varying'],
      'varchar': ['text', 'character varying'],
      'character varying': ['text', 'varchar'],
      'integer': ['bigint'],
      'bigint': ['integer'],
      'numeric': ['decimal', 'real', 'double precision'],
      'jsonb': ['json'],
      'json': ['jsonb']
    };

    return compatibleTypes[current]?.includes(target) || false;
  }

  /**
   * Update indexes after schema change
   */
  private async updateIndexes(tableName: string, schema: JsonSchema): Promise<void> {
    // Drop existing custom indexes (keep system indexes)
    await this.db.query(`
      DROP INDEX IF EXISTS idx_${tableName}_created_at;
    `);

    // Recreate indexes based on new schema
    await this.createIndexes(tableName, schema);
  }

  /**
   * Generate SQL column definitions from JSON schema properties
   */
  private generateColumns(schema: JsonSchema): string[] {
    const columns: string[] = [];

    for (const [propertyName, property] of Object.entries(schema.properties)) {
      const columnName = this.sanitizeColumnName(propertyName);
      const sqlType = this.mapJsonTypeToSql(property);
      const nullable = schema.required?.includes(propertyName) ? 'NOT NULL' : 'NULL';
      
      columns.push(`${columnName} ${sqlType} ${nullable}`);
    }

    return columns;
  }

  /**
   * Map JSON Schema types to PostgreSQL types
   */
  private mapJsonTypeToSql(property: SchemaProperty): string {
    switch (property.type) {
      case 'string':
        if (property.format === 'email') return 'VARCHAR(255)';
        if (property.format === 'date-time') return 'TIMESTAMP WITH TIME ZONE';
        if (property.format === 'date') return 'DATE';
        if (property.maxLength) return `VARCHAR(${property.maxLength})`;
        return 'TEXT';
      
      case 'number':
        return 'NUMERIC';
      
      case 'integer':
        if (property.minimum !== undefined && property.minimum >= 0 && property.maximum !== undefined && property.maximum <= 2147483647) {
          return 'INTEGER';
        }
        return 'BIGINT';
      
      case 'boolean':
        return 'BOOLEAN';
      
      case 'array':
        return 'JSONB';
      
      case 'object':
        return 'JSONB';
      
      default:
        return 'JSONB';
    }
  }

  /**
   * Create indexes for better query performance
   */
  private async createIndexes(tableName: string, schema: JsonSchema): Promise<void> {
    const indexPromises: Promise<any>[] = [];

    // Create index on commonly searched string fields
    for (const [propertyName, property] of Object.entries(schema.properties)) {
      if (property.type === 'string' && schema.required?.includes(propertyName)) {
        const columnName = this.sanitizeColumnName(propertyName);
        const indexName = `idx_${tableName}_${columnName}`;
        
        indexPromises.push(
          this.db.query(`CREATE INDEX IF NOT EXISTS ${indexName} ON ${tableName}(${columnName})`)
        );
      }
    }

    // Create composite index on created_at for time-based queries
    indexPromises.push(
      this.db.query(`CREATE INDEX IF NOT EXISTS idx_${tableName}_created_at ON ${tableName}(created_at)`)
    );

    await Promise.all(indexPromises);
  }

  /**
   * Insert data into dynamically created table
   */
  async insertData(tableName: string, data: Record<string, any>): Promise<string> {
    const sanitizedTableName = this.sanitizeTableName(tableName);
    
    const columns = Object.keys(data);
    const values = Object.values(data);
    const placeholders = values.map((_, index) => `$${index + 1}`);

    const insertSQL = `
      INSERT INTO ${sanitizedTableName} (${columns.join(', ')})
      VALUES (${placeholders.join(', ')})
      RETURNING id
    `;

    const result = await this.db.query(insertSQL, values);
    return result.rows[0].id;
  }

  /**
   * Update data in dynamically created table
   */
  async updateData(tableName: string, id: string, data: Record<string, any>): Promise<boolean> {
    const sanitizedTableName = this.sanitizeTableName(tableName);
    
    const columns = Object.keys(data);
    const values = Object.values(data);
    
    if (columns.length === 0) {
      throw new Error('No data provided for update');
    }

    const setClause = columns.map((col, index) => `${col} = $${index + 1}`).join(', ');
    values.push(id); // Add ID as the last parameter

    const updateSQL = `
      UPDATE ${sanitizedTableName} 
      SET ${setClause}, updated_at = NOW()
      WHERE id = $${values.length}
      RETURNING id
    `;

    const result = await this.db.query(updateSQL, values);
    return result.rows.length > 0;
  }

  /**
   * Delete data from dynamically created table
   */
  async deleteData(tableName: string, id: string): Promise<boolean> {
    const sanitizedTableName = this.sanitizeTableName(tableName);
    
    const deleteSQL = `DELETE FROM ${sanitizedTableName} WHERE id = $1 RETURNING id`;
    const result = await this.db.query(deleteSQL, [id]);
    
    return result.rows.length > 0;
  }

  /**
   * Get single record by ID
   */
  async getDataById(tableName: string, id: string): Promise<any | null> {
    const sanitizedTableName = this.sanitizeTableName(tableName);
    
    const selectSQL = `SELECT * FROM ${sanitizedTableName} WHERE id = $1`;
    const result = await this.db.query(selectSQL, [id]);
    
    return result.rows.length > 0 ? result.rows[0] : null;
  }

  /**
   * Query data from dynamically created table
   */
  async queryData(tableName: string, filters?: Record<string, any>): Promise<any[]> {
    const sanitizedTableName = this.sanitizeTableName(tableName);
    
    let whereClause = '';
    let values: any[] = [];

    if (filters && Object.keys(filters).length > 0) {
      const conditions = Object.entries(filters).map(([key, value], index) => {
        values.push(value);
        return `${this.sanitizeColumnName(key)} = $${index + 1}`;
      });
      whereClause = `WHERE ${conditions.join(' AND ')}`;
    }

    const selectSQL = `SELECT * FROM ${sanitizedTableName} ${whereClause} ORDER BY created_at DESC`;
    const result = await this.db.query(selectSQL, values);
    
    return result.rows;
  }

  /**
   * Check if table exists for a schema
   */
  async tableExists(schemaName: string): Promise<boolean> {
    const tableName = this.sanitizeTableName(schemaName);
    
    const result = await this.db.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = $1
      )
    `, [tableName]);

    return result.rows[0].exists;
  }

  /**
   * Drop table for a schema (careful!)
   */
  async dropTable(schemaName: string): Promise<void> {
    const tableName = this.sanitizeTableName(schemaName);
    
    await this.db.query(`DROP TABLE IF EXISTS ${tableName} CASCADE`);
    console.log(`Table '${tableName}' dropped successfully`);
  }

  /**
   * Get table schema information
   */
  async getTableSchema(schemaName: string): Promise<TableColumn[]> {
    const tableName = this.sanitizeTableName(schemaName);
    return await this.getTableColumns(tableName);
  }

  /**
   * Sanitize table name to prevent SQL injection
   */
  private sanitizeTableName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/^[0-9]/, '_$&') // Prefix with underscore if starts with number
      .substring(0, 63); // PostgreSQL identifier limit
  }

  /**
   * Sanitize column name to prevent SQL injection
   */
  private sanitizeColumnName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/^[0-9]/, '_$&')
      .substring(0, 63);
  }
}
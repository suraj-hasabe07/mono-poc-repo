"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DynamicTableService = void 0;
class DynamicTableService {
    constructor(db) {
        this.db = db;
    }
    /**
     * Create a database table based on JSON schema definition
     */
    async createTableFromSchema(schemaName, schemaDefinition) {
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
     * Generate SQL column definitions from JSON schema properties
     */
    generateColumns(schema) {
        const columns = [];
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
    mapJsonTypeToSql(property) {
        switch (property.type) {
            case 'string':
                if (property.format === 'email')
                    return 'VARCHAR(255)';
                if (property.format === 'date-time')
                    return 'TIMESTAMP WITH TIME ZONE';
                if (property.format === 'date')
                    return 'DATE';
                if (property.maxLength)
                    return `VARCHAR(${property.maxLength})`;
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
    async createIndexes(tableName, schema) {
        const indexPromises = [];
        // Create index on commonly searched string fields
        for (const [propertyName, property] of Object.entries(schema.properties)) {
            if (property.type === 'string' && schema.required?.includes(propertyName)) {
                const columnName = this.sanitizeColumnName(propertyName);
                const indexName = `idx_${tableName}_${columnName}`;
                indexPromises.push(this.db.query(`CREATE INDEX IF NOT EXISTS ${indexName} ON ${tableName}(${columnName})`));
            }
        }
        // Create composite index on created_at for time-based queries
        indexPromises.push(this.db.query(`CREATE INDEX IF NOT EXISTS idx_${tableName}_created_at ON ${tableName}(created_at)`));
        await Promise.all(indexPromises);
    }
    /**
     * Insert data into dynamically created table
     */
    async insertData(tableName, data) {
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
     * Query data from dynamically created table
     */
    async queryData(tableName, filters) {
        const sanitizedTableName = this.sanitizeTableName(tableName);
        let whereClause = '';
        let values = [];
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
    async tableExists(schemaName) {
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
    async dropTable(schemaName) {
        const tableName = this.sanitizeTableName(schemaName);
        await this.db.query(`DROP TABLE IF EXISTS ${tableName} CASCADE`);
        console.log(`Table '${tableName}' dropped successfully`);
    }
    /**
     * Sanitize table name to prevent SQL injection
     */
    sanitizeTableName(name) {
        return name
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_')
            .replace(/^[0-9]/, '_$&') // Prefix with underscore if starts with number
            .substring(0, 63); // PostgreSQL identifier limit
    }
    /**
     * Sanitize column name to prevent SQL injection
     */
    sanitizeColumnName(name) {
        return name
            .toLowerCase()
            .replace(/[^a-z0-9_]/g, '_')
            .replace(/^[0-9]/, '_$&')
            .substring(0, 63);
    }
}
exports.DynamicTableService = DynamicTableService;
//# sourceMappingURL=DynamicTableService.js.map
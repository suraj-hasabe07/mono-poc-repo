"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchemaRepositoryError = exports.SchemaRepository = void 0;
const DatabaseConnection_1 = require("../database/DatabaseConnection");
class SchemaRepository {
    constructor(db) {
        this.db = db || DatabaseConnection_1.DatabaseConnection.getInstance();
    }
    async create(schema) {
        const query = `
      INSERT INTO business_object_schemas (name, version, schema_definition, metadata)
      VALUES ($1, $2, $3, $4)
      RETURNING id, name, version, schema_definition, created_at, updated_at, metadata
    `;
        try {
            const result = await this.db.query(query, [
                schema.name,
                schema.version,
                JSON.stringify(schema.schema_definition),
                schema.metadata ? JSON.stringify(schema.metadata) : null
            ]);
            if (result.rows.length === 0) {
                throw new Error('Failed to create schema - no rows returned');
            }
            return this.mapRowToSchema(result.rows[0]);
        }
        catch (error) {
            if (error.code === '23505') { // Unique constraint violation
                throw new SchemaRepositoryError(`Schema with name '${schema.name}' and version '${schema.version}' already exists`, error);
            }
            throw new SchemaRepositoryError('Failed to create schema', error);
        }
    }
    async findById(id) {
        const query = `
      SELECT id, name, version, schema_definition, created_at, updated_at, metadata
      FROM business_object_schemas
      WHERE id = $1
    `;
        try {
            const result = await this.db.query(query, [id]);
            if (result.rows.length === 0) {
                return null;
            }
            return this.mapRowToSchema(result.rows[0]);
        }
        catch (error) {
            throw new SchemaRepositoryError(`Failed to find schema with id '${id}'`, error);
        }
    }
    async update(id, schema) {
        return await this.db.transaction(async (client) => {
            // First check if the schema exists
            const existsQuery = 'SELECT id FROM business_object_schemas WHERE id = $1';
            const existsResult = await client.query(existsQuery, [id]);
            if (existsResult.rows.length === 0) {
                return null;
            }
            // Build dynamic update query
            const updateFields = [];
            const updateValues = [];
            let paramIndex = 1;
            if (schema.name !== undefined) {
                updateFields.push(`name = $${paramIndex++}`);
                updateValues.push(schema.name);
            }
            if (schema.version !== undefined) {
                updateFields.push(`version = $${paramIndex++}`);
                updateValues.push(schema.version);
            }
            if (schema.schema_definition !== undefined) {
                updateFields.push(`schema_definition = $${paramIndex++}`);
                updateValues.push(JSON.stringify(schema.schema_definition));
            }
            if (schema.metadata !== undefined) {
                updateFields.push(`metadata = $${paramIndex++}`);
                updateValues.push(schema.metadata ? JSON.stringify(schema.metadata) : null);
            }
            if (updateFields.length === 0) {
                // No fields to update, return current schema
                const selectQuery = `
          SELECT id, name, version, schema_definition, created_at, updated_at, metadata
          FROM business_object_schemas
          WHERE id = $1
        `;
                const result = await client.query(selectQuery, [id]);
                return this.mapRowToSchema(result.rows[0]);
            }
            // Add id parameter for WHERE clause
            updateValues.push(id);
            const updateQuery = `
        UPDATE business_object_schemas
        SET ${updateFields.join(', ')}
        WHERE id = $${paramIndex}
        RETURNING id, name, version, schema_definition, created_at, updated_at, metadata
      `;
            try {
                const result = await client.query(updateQuery, updateValues);
                return this.mapRowToSchema(result.rows[0]);
            }
            catch (error) {
                if (error.code === '23505') { // Unique constraint violation
                    throw new SchemaRepositoryError(`Schema with name '${schema.name}' and version '${schema.version}' already exists`, error);
                }
                throw new SchemaRepositoryError(`Failed to update schema with id '${id}'`, error);
            }
        });
    }
    async delete(id) {
        const query = 'DELETE FROM business_object_schemas WHERE id = $1';
        try {
            const result = await this.db.query(query, [id]);
            return result.rowCount > 0;
        }
        catch (error) {
            throw new SchemaRepositoryError(`Failed to delete schema with id '${id}'`, error);
        }
    }
    async findAll() {
        const query = `
      SELECT id, name, version, schema_definition, created_at, updated_at, metadata
      FROM business_object_schemas
      ORDER BY created_at DESC
    `;
        try {
            const result = await this.db.query(query);
            return result.rows.map((row) => this.mapRowToSchema(row));
        }
        catch (error) {
            throw new SchemaRepositoryError('Failed to retrieve all schemas', error);
        }
    }
    async findByNameAndVersion(name, version) {
        const query = `
      SELECT id, name, version, schema_definition, created_at, updated_at, metadata
      FROM business_object_schemas
      WHERE name = $1 AND version = $2
    `;
        try {
            const result = await this.db.query(query, [name, version]);
            if (result.rows.length === 0) {
                return null;
            }
            return this.mapRowToSchema(result.rows[0]);
        }
        catch (error) {
            throw new SchemaRepositoryError(`Failed to find schema with name '${name}' and version '${version}'`, error);
        }
    }
    mapRowToSchema(row) {
        return {
            id: row.id,
            name: row.name,
            version: row.version,
            schema_definition: row.schema_definition,
            created_at: new Date(row.created_at),
            updated_at: new Date(row.updated_at),
            metadata: row.metadata || undefined
        };
    }
}
exports.SchemaRepository = SchemaRepository;
class SchemaRepositoryError extends Error {
    constructor(message, originalError) {
        super(message);
        this.originalError = originalError;
        this.name = 'SchemaRepositoryError';
    }
}
exports.SchemaRepositoryError = SchemaRepositoryError;
//# sourceMappingURL=SchemaRepository.js.map
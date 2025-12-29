import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import fc from 'fast-check';
import { SchemaRepository, ISchemaRepository } from '../SchemaRepository';
import { BusinessObjectSchema } from '../../models/BusinessObjectSchema';
import { DatabaseConnection, DatabaseConfig } from '../../database/DatabaseConnection';
import { DatabaseInitializer } from '../../database/DatabaseInitializer';

describe('SchemaRepository Property Tests', () => {
  let repository: ISchemaRepository;
  let db: DatabaseConnection;
  let initializer: DatabaseInitializer;

  beforeAll(async () => {
    // Use test database configuration
    const testConfig: DatabaseConfig = {
      host: process.env.TEST_DB_HOST || 'localhost',
      port: parseInt(process.env.TEST_DB_PORT || '5432'),
      database: process.env.TEST_DB_NAME || 'schema_management_test',
      username: process.env.TEST_DB_USER || 'postgres',
      password: process.env.TEST_DB_PASSWORD || 'password',
      maxConnections: 5,
    };

    try {
      db = DatabaseConnection.getInstance(testConfig);
      initializer = new DatabaseInitializer(testConfig);
      
      // Initialize test database
      await initializer.initialize();
      
      repository = new SchemaRepository(db);
    } catch (error) {
      console.warn('Database not available for property tests. Skipping database-dependent tests.');
      // Set a flag to skip tests
      (global as any).skipDatabaseTests = true;
    }
  });

  afterAll(async () => {
    if (db) {
      await db.close();
    }
  });

  beforeEach(async () => {
    // Clean up test data before each test
    if (!(global as any).skipDatabaseTests && db) {
      await db.query('DELETE FROM business_object_schemas');
    }
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 3: CRUD Operations Completeness**
   * **Validates: Requirements 1.3**
   */
  describe('Property 3: CRUD Operations Completeness', () => {
    it('should support complete CRUD lifecycle for any valid schema', async () => {
      if ((global as any).skipDatabaseTests) {
        console.log('Skipping test - database not available');
        return;
      }
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
            schema_definition: fc.object(),
            metadata: fc.option(fc.record({
              description: fc.option(fc.string(), { nil: undefined }),
              tags: fc.option(fc.array(fc.string()), { nil: undefined }),
              author: fc.option(fc.string(), { nil: undefined })
            }), { nil: undefined })
          }),
          async (schemaData) => {
            // CREATE: Should successfully create a schema
            const created = await repository.create(schemaData);
            
            expect(created.id).toBeDefined();
            expect(created.name).toBe(schemaData.name);
            expect(created.version).toBe(schemaData.version);
            expect(created.schema_definition).toEqual(schemaData.schema_definition);
            expect(created.metadata).toEqual(schemaData.metadata);
            expect(created.created_at).toBeInstanceOf(Date);
            expect(created.updated_at).toBeInstanceOf(Date);

            // READ: Should successfully retrieve the created schema
            const retrieved = await repository.findById(created.id);
            expect(retrieved).not.toBeNull();
            expect(retrieved!.id).toBe(created.id);
            expect(retrieved!.name).toBe(created.name);
            expect(retrieved!.version).toBe(created.version);
            expect(retrieved!.schema_definition).toEqual(created.schema_definition);

            // UPDATE: Should successfully update the schema
            const updateData = {
              name: schemaData.name + '_updated',
              schema_definition: { ...(schemaData.schema_definition as object), updated: true }
            };
            const updated = await repository.update(created.id, updateData);
            expect(updated).not.toBeNull();
            expect(updated!.name).toBe(updateData.name);
            expect(updated!.schema_definition).toEqual(updateData.schema_definition);
            expect(updated!.version).toBe(created.version); // Version should remain unchanged

            // DELETE: Should successfully delete the schema
            const deleted = await repository.delete(created.id);
            expect(deleted).toBe(true);

            // Verify deletion
            const afterDelete = await repository.findById(created.id);
            expect(afterDelete).toBeNull();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle non-existent IDs gracefully', async () => {
      if ((global as any).skipDatabaseTests) {
        console.log('Skipping test - database not available');
        return;
      }
      await fc.assert(
        fc.asyncProperty(
          fc.uuid(),
          async (nonExistentId) => {
            // READ non-existent should return null
            const retrieved = await repository.findById(nonExistentId);
            expect(retrieved).toBeNull();

            // UPDATE non-existent should return null
            const updated = await repository.update(nonExistentId, { name: 'test' });
            expect(updated).toBeNull();

            // DELETE non-existent should return false
            const deleted = await repository.delete(nonExistentId);
            expect(deleted).toBe(false);
          }
        ),
        { numRuns: 50 }
      );
    });
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 5: Complex JSON Storage Capability**
   * **Validates: Requirements 2.5**
   */
  describe('Property 5: Complex JSON Storage Capability', () => {
    it('should store and retrieve complex nested JSON objects without data loss', async () => {
      if ((global as any).skipDatabaseTests) {
        console.log('Skipping test - database not available');
        return;
      }
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
            schema_definition: fc.object()
          }),
          async (schemaData) => {
            // Create schema with complex JSON
            const created = await repository.create(schemaData);
            
            // Retrieve and verify the complex JSON is preserved exactly
            const retrieved = await repository.findById(created.id);
            expect(retrieved).not.toBeNull();
            
            // Deep equality check for complex nested structures
            expect(retrieved!.schema_definition).toEqual(schemaData.schema_definition);
            
            // Verify JSON serialization round-trip integrity
            const originalJson = JSON.stringify(schemaData.schema_definition);
            const retrievedJson = JSON.stringify(retrieved!.schema_definition);
            expect(retrievedJson).toBe(originalJson);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle arrays, objects, and primitive values in nested structures', async () => {
      if ((global as any).skipDatabaseTests) {
        console.log('Skipping test - database not available');
        return;
      }
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
            schema_definition: fc.record({
              primitives: fc.record({
                string: fc.string(),
                number: fc.float(),
                boolean: fc.boolean(),
                null_value: fc.constant(null)
              }),
              arrays: fc.record({
                strings: fc.array(fc.string()),
                numbers: fc.array(fc.integer()),
                mixed: fc.array(fc.oneof(fc.string(), fc.integer(), fc.boolean()))
              }),
              nested_objects: fc.record({
                level1: fc.record({
                  level2: fc.record({
                    level3: fc.record({
                      deep_value: fc.string()
                    })
                  })
                })
              })
            })
          }),
          async (schemaData) => {
            const created = await repository.create(schemaData);
            const retrieved = await repository.findById(created.id);
            
            expect(retrieved).not.toBeNull();
            expect(retrieved!.schema_definition).toEqual(schemaData.schema_definition);
            
            // Verify specific nested access works
            const def = retrieved!.schema_definition as any;
            expect(def.primitives.string).toBe(schemaData.schema_definition.primitives.string);
            expect(def.arrays.strings).toEqual(schemaData.schema_definition.arrays.strings);
            expect(def.nested_objects.level1.level2.level3.deep_value)
              .toBe(schemaData.schema_definition.nested_objects.level1.level2.level3.deep_value);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  /**
   * **Feature: dynamic-data-schema-management, Property 8: Storage Completeness**
   * **Validates: Requirements 3.3**
   */
  describe('Property 8: Storage Completeness', () => {
    it('should save complete JSON object to JSONB column without data loss or modification', async () => {
      if ((global as any).skipDatabaseTests) {
        console.log('Skipping test - database not available');
        return;
      }
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
            schema_definition: fc.object()
          }),
          async (schemaData) => {
            // Store the original JSON object
            const originalDefinition = schemaData.schema_definition;
            
            // Create schema - this should store the complete JSON object
            const created = await repository.create(schemaData);
            
            // Verify the stored object is complete and unmodified
            expect(created.schema_definition).toEqual(originalDefinition);
            
            // Retrieve directly from database to verify JSONB storage completeness
            const retrieved = await repository.findById(created.id);
            expect(retrieved).not.toBeNull();
            
            // Verify no data loss occurred during storage
            expect(retrieved!.schema_definition).toEqual(originalDefinition);
            
            // Verify no modification occurred - exact structural match
            const originalKeys = Object.keys(originalDefinition as object).sort();
            const storedKeys = Object.keys(retrieved!.schema_definition as object).sort();
            expect(storedKeys).toEqual(originalKeys);
            
            // Verify JSON serialization produces identical results
            const originalSerialized = JSON.stringify(originalDefinition);
            const storedSerialized = JSON.stringify(retrieved!.schema_definition);
            expect(storedSerialized).toBe(originalSerialized);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should preserve all data types and values without modification', async () => {
      if ((global as any).skipDatabaseTests) {
        console.log('Skipping test - database not available');
        return;
      }
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
            schema_definition: fc.record({
              string_field: fc.string(),
              number_field: fc.float(),
              integer_field: fc.integer(),
              boolean_field: fc.boolean(),
              null_field: fc.constant(null),
              array_field: fc.array(fc.oneof(fc.string(), fc.integer(), fc.boolean())),
              object_field: fc.record({
                nested_string: fc.string(),
                nested_number: fc.float()
              }),
              empty_object: fc.constant({}),
              empty_array: fc.constant([])
            })
          }),
          async (schemaData) => {
            const created = await repository.create(schemaData);
            const retrieved = await repository.findById(created.id);
            
            expect(retrieved).not.toBeNull();
            const def = retrieved!.schema_definition as any;
            const original = schemaData.schema_definition;
            
            // Verify each data type is preserved exactly
            expect(typeof def.string_field).toBe('string');
            expect(def.string_field).toBe(original.string_field);
            
            expect(typeof def.number_field).toBe('number');
            expect(def.number_field).toBe(original.number_field);
            
            expect(typeof def.integer_field).toBe('number');
            expect(def.integer_field).toBe(original.integer_field);
            
            expect(typeof def.boolean_field).toBe('boolean');
            expect(def.boolean_field).toBe(original.boolean_field);
            
            expect(def.null_field).toBeNull();
            
            expect(Array.isArray(def.array_field)).toBe(true);
            expect(def.array_field).toEqual(original.array_field);
            
            expect(typeof def.object_field).toBe('object');
            expect(def.object_field).toEqual(original.object_field);
            
            expect(def.empty_object).toEqual({});
            expect(def.empty_array).toEqual([]);
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const fast_check_1 = __importDefault(require("fast-check"));
const SchemaRepository_1 = require("../SchemaRepository");
const DatabaseConnection_1 = require("../../database/DatabaseConnection");
const DatabaseInitializer_1 = require("../../database/DatabaseInitializer");
(0, globals_1.describe)('SchemaRepository Property Tests', () => {
    let repository;
    let db;
    let initializer;
    (0, globals_1.beforeAll)(async () => {
        // Use test database configuration
        const testConfig = {
            host: process.env.TEST_DB_HOST || 'localhost',
            port: parseInt(process.env.TEST_DB_PORT || '5432'),
            database: process.env.TEST_DB_NAME || 'schema_management_test',
            username: process.env.TEST_DB_USER || 'postgres',
            password: process.env.TEST_DB_PASSWORD || 'password',
            maxConnections: 5,
        };
        try {
            db = DatabaseConnection_1.DatabaseConnection.getInstance(testConfig);
            initializer = new DatabaseInitializer_1.DatabaseInitializer(testConfig);
            // Initialize test database
            await initializer.initialize();
            repository = new SchemaRepository_1.SchemaRepository(db);
        }
        catch (error) {
            console.warn('Database not available for property tests. Skipping database-dependent tests.');
            // Set a flag to skip tests
            global.skipDatabaseTests = true;
        }
    });
    (0, globals_1.afterAll)(async () => {
        if (db) {
            await db.close();
        }
    });
    (0, globals_1.beforeEach)(async () => {
        // Clean up test data before each test
        if (!global.skipDatabaseTests && db) {
            await db.query('DELETE FROM business_object_schemas');
        }
    });
    /**
     * **Feature: dynamic-data-schema-management, Property 3: CRUD Operations Completeness**
     * **Validates: Requirements 1.3**
     */
    (0, globals_1.describe)('Property 3: CRUD Operations Completeness', () => {
        (0, globals_1.it)('should support complete CRUD lifecycle for any valid schema', async () => {
            if (global.skipDatabaseTests) {
                console.log('Skipping test - database not available');
                return;
            }
            await fast_check_1.default.assert(fast_check_1.default.asyncProperty(fast_check_1.default.record({
                name: fast_check_1.default.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fast_check_1.default.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                schema_definition: fast_check_1.default.object(),
                metadata: fast_check_1.default.option(fast_check_1.default.record({
                    description: fast_check_1.default.option(fast_check_1.default.string(), { nil: undefined }),
                    tags: fast_check_1.default.option(fast_check_1.default.array(fast_check_1.default.string()), { nil: undefined }),
                    author: fast_check_1.default.option(fast_check_1.default.string(), { nil: undefined })
                }), { nil: undefined })
            }), async (schemaData) => {
                // CREATE: Should successfully create a schema
                const created = await repository.create(schemaData);
                (0, globals_1.expect)(created.id).toBeDefined();
                (0, globals_1.expect)(created.name).toBe(schemaData.name);
                (0, globals_1.expect)(created.version).toBe(schemaData.version);
                (0, globals_1.expect)(created.schema_definition).toEqual(schemaData.schema_definition);
                (0, globals_1.expect)(created.metadata).toEqual(schemaData.metadata);
                (0, globals_1.expect)(created.created_at).toBeInstanceOf(Date);
                (0, globals_1.expect)(created.updated_at).toBeInstanceOf(Date);
                // READ: Should successfully retrieve the created schema
                const retrieved = await repository.findById(created.id);
                (0, globals_1.expect)(retrieved).not.toBeNull();
                (0, globals_1.expect)(retrieved.id).toBe(created.id);
                (0, globals_1.expect)(retrieved.name).toBe(created.name);
                (0, globals_1.expect)(retrieved.version).toBe(created.version);
                (0, globals_1.expect)(retrieved.schema_definition).toEqual(created.schema_definition);
                // UPDATE: Should successfully update the schema
                const updateData = {
                    name: schemaData.name + '_updated',
                    schema_definition: { ...schemaData.schema_definition, updated: true }
                };
                const updated = await repository.update(created.id, updateData);
                (0, globals_1.expect)(updated).not.toBeNull();
                (0, globals_1.expect)(updated.name).toBe(updateData.name);
                (0, globals_1.expect)(updated.schema_definition).toEqual(updateData.schema_definition);
                (0, globals_1.expect)(updated.version).toBe(created.version); // Version should remain unchanged
                // DELETE: Should successfully delete the schema
                const deleted = await repository.delete(created.id);
                (0, globals_1.expect)(deleted).toBe(true);
                // Verify deletion
                const afterDelete = await repository.findById(created.id);
                (0, globals_1.expect)(afterDelete).toBeNull();
            }), { numRuns: 100 });
        });
        (0, globals_1.it)('should handle non-existent IDs gracefully', async () => {
            if (global.skipDatabaseTests) {
                console.log('Skipping test - database not available');
                return;
            }
            await fast_check_1.default.assert(fast_check_1.default.asyncProperty(fast_check_1.default.uuid(), async (nonExistentId) => {
                // READ non-existent should return null
                const retrieved = await repository.findById(nonExistentId);
                (0, globals_1.expect)(retrieved).toBeNull();
                // UPDATE non-existent should return null
                const updated = await repository.update(nonExistentId, { name: 'test' });
                (0, globals_1.expect)(updated).toBeNull();
                // DELETE non-existent should return false
                const deleted = await repository.delete(nonExistentId);
                (0, globals_1.expect)(deleted).toBe(false);
            }), { numRuns: 50 });
        });
    });
    /**
     * **Feature: dynamic-data-schema-management, Property 5: Complex JSON Storage Capability**
     * **Validates: Requirements 2.5**
     */
    (0, globals_1.describe)('Property 5: Complex JSON Storage Capability', () => {
        (0, globals_1.it)('should store and retrieve complex nested JSON objects without data loss', async () => {
            if (global.skipDatabaseTests) {
                console.log('Skipping test - database not available');
                return;
            }
            await fast_check_1.default.assert(fast_check_1.default.asyncProperty(fast_check_1.default.record({
                name: fast_check_1.default.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fast_check_1.default.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                schema_definition: fast_check_1.default.object()
            }), async (schemaData) => {
                // Create schema with complex JSON
                const created = await repository.create(schemaData);
                // Retrieve and verify the complex JSON is preserved exactly
                const retrieved = await repository.findById(created.id);
                (0, globals_1.expect)(retrieved).not.toBeNull();
                // Deep equality check for complex nested structures
                (0, globals_1.expect)(retrieved.schema_definition).toEqual(schemaData.schema_definition);
                // Verify JSON serialization round-trip integrity
                const originalJson = JSON.stringify(schemaData.schema_definition);
                const retrievedJson = JSON.stringify(retrieved.schema_definition);
                (0, globals_1.expect)(retrievedJson).toBe(originalJson);
            }), { numRuns: 100 });
        });
        (0, globals_1.it)('should handle arrays, objects, and primitive values in nested structures', async () => {
            if (global.skipDatabaseTests) {
                console.log('Skipping test - database not available');
                return;
            }
            await fast_check_1.default.assert(fast_check_1.default.asyncProperty(fast_check_1.default.record({
                name: fast_check_1.default.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fast_check_1.default.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                schema_definition: fast_check_1.default.record({
                    primitives: fast_check_1.default.record({
                        string: fast_check_1.default.string(),
                        number: fast_check_1.default.float(),
                        boolean: fast_check_1.default.boolean(),
                        null_value: fast_check_1.default.constant(null)
                    }),
                    arrays: fast_check_1.default.record({
                        strings: fast_check_1.default.array(fast_check_1.default.string()),
                        numbers: fast_check_1.default.array(fast_check_1.default.integer()),
                        mixed: fast_check_1.default.array(fast_check_1.default.oneof(fast_check_1.default.string(), fast_check_1.default.integer(), fast_check_1.default.boolean()))
                    }),
                    nested_objects: fast_check_1.default.record({
                        level1: fast_check_1.default.record({
                            level2: fast_check_1.default.record({
                                level3: fast_check_1.default.record({
                                    deep_value: fast_check_1.default.string()
                                })
                            })
                        })
                    })
                })
            }), async (schemaData) => {
                const created = await repository.create(schemaData);
                const retrieved = await repository.findById(created.id);
                (0, globals_1.expect)(retrieved).not.toBeNull();
                (0, globals_1.expect)(retrieved.schema_definition).toEqual(schemaData.schema_definition);
                // Verify specific nested access works
                const def = retrieved.schema_definition;
                (0, globals_1.expect)(def.primitives.string).toBe(schemaData.schema_definition.primitives.string);
                (0, globals_1.expect)(def.arrays.strings).toEqual(schemaData.schema_definition.arrays.strings);
                (0, globals_1.expect)(def.nested_objects.level1.level2.level3.deep_value)
                    .toBe(schemaData.schema_definition.nested_objects.level1.level2.level3.deep_value);
            }), { numRuns: 100 });
        });
    });
    /**
     * **Feature: dynamic-data-schema-management, Property 8: Storage Completeness**
     * **Validates: Requirements 3.3**
     */
    (0, globals_1.describe)('Property 8: Storage Completeness', () => {
        (0, globals_1.it)('should save complete JSON object to JSONB column without data loss or modification', async () => {
            if (global.skipDatabaseTests) {
                console.log('Skipping test - database not available');
                return;
            }
            await fast_check_1.default.assert(fast_check_1.default.asyncProperty(fast_check_1.default.record({
                name: fast_check_1.default.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fast_check_1.default.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                schema_definition: fast_check_1.default.object()
            }), async (schemaData) => {
                // Store the original JSON object
                const originalDefinition = schemaData.schema_definition;
                // Create schema - this should store the complete JSON object
                const created = await repository.create(schemaData);
                // Verify the stored object is complete and unmodified
                (0, globals_1.expect)(created.schema_definition).toEqual(originalDefinition);
                // Retrieve directly from database to verify JSONB storage completeness
                const retrieved = await repository.findById(created.id);
                (0, globals_1.expect)(retrieved).not.toBeNull();
                // Verify no data loss occurred during storage
                (0, globals_1.expect)(retrieved.schema_definition).toEqual(originalDefinition);
                // Verify no modification occurred - exact structural match
                const originalKeys = Object.keys(originalDefinition).sort();
                const storedKeys = Object.keys(retrieved.schema_definition).sort();
                (0, globals_1.expect)(storedKeys).toEqual(originalKeys);
                // Verify JSON serialization produces identical results
                const originalSerialized = JSON.stringify(originalDefinition);
                const storedSerialized = JSON.stringify(retrieved.schema_definition);
                (0, globals_1.expect)(storedSerialized).toBe(originalSerialized);
            }), { numRuns: 100 });
        });
        (0, globals_1.it)('should preserve all data types and values without modification', async () => {
            if (global.skipDatabaseTests) {
                console.log('Skipping test - database not available');
                return;
            }
            await fast_check_1.default.assert(fast_check_1.default.asyncProperty(fast_check_1.default.record({
                name: fast_check_1.default.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fast_check_1.default.string({ minLength: 1, maxLength: 20 }).filter(s => s.trim().length > 0),
                schema_definition: fast_check_1.default.record({
                    string_field: fast_check_1.default.string(),
                    number_field: fast_check_1.default.float(),
                    integer_field: fast_check_1.default.integer(),
                    boolean_field: fast_check_1.default.boolean(),
                    null_field: fast_check_1.default.constant(null),
                    array_field: fast_check_1.default.array(fast_check_1.default.oneof(fast_check_1.default.string(), fast_check_1.default.integer(), fast_check_1.default.boolean())),
                    object_field: fast_check_1.default.record({
                        nested_string: fast_check_1.default.string(),
                        nested_number: fast_check_1.default.float()
                    }),
                    empty_object: fast_check_1.default.constant({}),
                    empty_array: fast_check_1.default.constant([])
                })
            }), async (schemaData) => {
                const created = await repository.create(schemaData);
                const retrieved = await repository.findById(created.id);
                (0, globals_1.expect)(retrieved).not.toBeNull();
                const def = retrieved.schema_definition;
                const original = schemaData.schema_definition;
                // Verify each data type is preserved exactly
                (0, globals_1.expect)(typeof def.string_field).toBe('string');
                (0, globals_1.expect)(def.string_field).toBe(original.string_field);
                (0, globals_1.expect)(typeof def.number_field).toBe('number');
                (0, globals_1.expect)(def.number_field).toBe(original.number_field);
                (0, globals_1.expect)(typeof def.integer_field).toBe('number');
                (0, globals_1.expect)(def.integer_field).toBe(original.integer_field);
                (0, globals_1.expect)(typeof def.boolean_field).toBe('boolean');
                (0, globals_1.expect)(def.boolean_field).toBe(original.boolean_field);
                (0, globals_1.expect)(def.null_field).toBeNull();
                (0, globals_1.expect)(Array.isArray(def.array_field)).toBe(true);
                (0, globals_1.expect)(def.array_field).toEqual(original.array_field);
                (0, globals_1.expect)(typeof def.object_field).toBe('object');
                (0, globals_1.expect)(def.object_field).toEqual(original.object_field);
                (0, globals_1.expect)(def.empty_object).toEqual({});
                (0, globals_1.expect)(def.empty_array).toEqual([]);
            }), { numRuns: 100 });
        });
    });
});
//# sourceMappingURL=SchemaRepository.property.test.js.map
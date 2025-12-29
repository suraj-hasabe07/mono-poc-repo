"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const globals_1 = require("@jest/globals");
const fc = __importStar(require("fast-check"));
const SchemaService_1 = require("../SchemaService");
/**
 * **Feature: dynamic-data-schema-management, Property 4: Interface Consistency**
 * **Validates: Requirements 1.5**
 *
 * For any schema operation, the runtime behavior should conform exactly to the contracts
 * defined in the generated backend interfaces
 */
(0, globals_1.describe)('SchemaService Property Tests', () => {
    let schemaService;
    let mockRepository;
    let mockConfigProcessor;
    (0, globals_1.beforeEach)(() => {
        // Create mock repository
        mockRepository = {
            create: jest.fn(),
            findById: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
            findAll: jest.fn(),
            findByNameAndVersion: jest.fn(),
        };
        // Create mock config processor
        mockConfigProcessor = {
            loadConfig: jest.fn(),
            generateCRUDOperations: jest.fn(),
            validateSchemaDefinitionFlexibility: jest.fn(),
            getEntityConfig: jest.fn(),
        };
        // Set up default mock behaviors for interface consistency
        mockConfigProcessor.validateSchemaDefinitionFlexibility.mockReturnValue(true);
        mockConfigProcessor.generateCRUDOperations.mockReturnValue({
            create: jest.fn(),
            read: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
        });
        schemaService = new SchemaService_1.SchemaService(mockRepository, mockConfigProcessor);
    });
    (0, globals_1.afterEach)(() => {
        jest.clearAllMocks();
    });
    (0, globals_1.describe)('Property 4: Interface Consistency', () => {
        (0, globals_1.it)('should maintain interface consistency for all schema operations', async () => {
            await fc.assert(fc.asyncProperty(
            // Generate arbitrary schema requests with valid JSON objects (no metadata to avoid complexity)
            fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue({ maxDepth: 3 }).filter(val => val !== null && typeof val === 'object'),
            }), fc.uuid(), async (schemaRequest, schemaId) => {
                // Mock repository responses to simulate successful operations
                const mockCreatedSchema = {
                    id: schemaId,
                    name: schemaRequest.name,
                    version: schemaRequest.version,
                    schema_definition: schemaRequest.schema_definition,
                    created_at: new Date(),
                    updated_at: new Date(),
                    metadata: schemaRequest.metadata,
                };
                mockRepository.findByNameAndVersion.mockResolvedValue(null); // No duplicates
                mockRepository.create.mockResolvedValue(mockCreatedSchema);
                mockRepository.findById.mockResolvedValue(mockCreatedSchema);
                mockRepository.update.mockResolvedValue(mockCreatedSchema);
                mockRepository.delete.mockResolvedValue(true);
                mockRepository.findAll.mockResolvedValue([mockCreatedSchema]);
                // Test CREATE operation interface consistency
                const created = await schemaService.createSchema(schemaRequest);
                // Verify the interface contract is maintained
                (0, globals_1.expect)(created).toHaveProperty('id');
                (0, globals_1.expect)(created).toHaveProperty('name', schemaRequest.name);
                (0, globals_1.expect)(created).toHaveProperty('version', schemaRequest.version);
                (0, globals_1.expect)(created).toHaveProperty('schema_definition');
                (0, globals_1.expect)(created).toHaveProperty('created_at');
                (0, globals_1.expect)(created).toHaveProperty('updated_at');
                // Verify schema_definition is treated as flexible object (Requirements 1.2)
                (0, globals_1.expect)(typeof created.schema_definition).toBe('object');
                (0, globals_1.expect)(created.schema_definition).toEqual(schemaRequest.schema_definition);
                // Test READ operation interface consistency
                const retrieved = await schemaService.getSchemaById(schemaId);
                (0, globals_1.expect)(retrieved).not.toBeNull();
                (0, globals_1.expect)(retrieved).toMatchObject({
                    id: schemaId,
                    name: schemaRequest.name,
                    version: schemaRequest.version,
                    schema_definition: schemaRequest.schema_definition,
                });
                // Test UPDATE operation interface consistency
                const updateRequest = { name: schemaRequest.name + '_updated' };
                const updated = await schemaService.updateSchema(schemaId, updateRequest);
                (0, globals_1.expect)(updated).not.toBeNull();
                (0, globals_1.expect)(updated).toHaveProperty('id', schemaId);
                // Test DELETE operation interface consistency
                const deleted = await schemaService.deleteSchema(schemaId);
                (0, globals_1.expect)(typeof deleted).toBe('boolean');
                // Test LIST operation interface consistency
                const allSchemas = await schemaService.getAllSchemas();
                (0, globals_1.expect)(Array.isArray(allSchemas)).toBe(true);
                allSchemas.forEach(schema => {
                    (0, globals_1.expect)(schema).toHaveProperty('id');
                    (0, globals_1.expect)(schema).toHaveProperty('name');
                    (0, globals_1.expect)(schema).toHaveProperty('version');
                    (0, globals_1.expect)(schema).toHaveProperty('schema_definition');
                    (0, globals_1.expect)(schema).toHaveProperty('created_at');
                    (0, globals_1.expect)(schema).toHaveProperty('updated_at');
                });
                // Verify interface consistency validation was called
                (0, globals_1.expect)(mockConfigProcessor.validateSchemaDefinitionFlexibility).toHaveBeenCalledWith('BusinessObjectSchema');
                (0, globals_1.expect)(mockConfigProcessor.generateCRUDOperations).toHaveBeenCalledWith('BusinessObjectSchema');
            }), { numRuns: 100 });
        });
        (0, globals_1.it)('should enforce interface constraints when configuration is invalid', async () => {
            await fc.assert(fc.asyncProperty(fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue({ maxDepth: 2 }).filter(val => val !== null && typeof val === 'object'),
            }), async (schemaRequest) => {
                // Test when schema_definition flexibility is not supported
                mockConfigProcessor.validateSchemaDefinitionFlexibility.mockReturnValue(false);
                mockRepository.findByNameAndVersion.mockResolvedValue(null);
                await (0, globals_1.expect)(schemaService.createSchema(schemaRequest))
                    .rejects
                    .toThrow('Configuration does not support flexible schema definitions');
                // Test when CRUD operations are not properly configured
                mockConfigProcessor.validateSchemaDefinitionFlexibility.mockReturnValue(true);
                mockConfigProcessor.generateCRUDOperations.mockReturnValue(null);
                await (0, globals_1.expect)(schemaService.createSchema(schemaRequest))
                    .rejects
                    .toThrow('CRUD operations not properly configured for BusinessObjectSchema');
            }), { numRuns: 50 });
        });
        (0, globals_1.it)('should maintain type safety for schema_definition as flexible object', async () => {
            await fc.assert(fc.asyncProperty(fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                schema_definition: fc.oneof(fc.jsonValue({ maxDepth: 3 }).filter(val => val !== null && typeof val === 'object'), fc.record({
                    nested: fc.jsonValue({ maxDepth: 2 }).filter(val => val !== null && typeof val === 'object'),
                    array: fc.array(fc.integer()),
                    string: fc.string(),
                    number: fc.float().filter(n => Number.isFinite(n) && !Object.is(n, -0)),
                    boolean: fc.boolean(),
                })),
            }), async (schemaRequest) => {
                const mockCreatedSchema = {
                    id: 'test-id',
                    name: schemaRequest.name,
                    version: schemaRequest.version,
                    schema_definition: schemaRequest.schema_definition,
                    created_at: new Date(),
                    updated_at: new Date(),
                };
                mockRepository.findByNameAndVersion.mockResolvedValue(null);
                mockRepository.create.mockResolvedValue(mockCreatedSchema);
                const created = await schemaService.createSchema(schemaRequest);
                // Verify that schema_definition maintains its flexible nature
                (0, globals_1.expect)(typeof created.schema_definition).toBe('object');
                (0, globals_1.expect)(created.schema_definition).toEqual(schemaRequest.schema_definition);
                // Verify that the interface allows any valid JSON object structure
                const serialized = JSON.stringify(created.schema_definition);
                const deserialized = JSON.parse(serialized);
                (0, globals_1.expect)(deserialized).toEqual(schemaRequest.schema_definition);
            }), { numRuns: 100 });
        });
    });
    (0, globals_1.describe)('Property 7: Request Validation', () => {
        /**
         * **Feature: dynamic-data-schema-management, Property 7: Request Validation**
         * **Validates: Requirements 3.2**
         *
         * For any API request, the system should properly validate the request format
         * and reject invalid requests with appropriate error messages
         */
        (0, globals_1.it)('should properly validate request format and reject invalid requests', async () => {
            await fc.assert(fc.asyncProperty(
            // Generate invalid request structures
            fc.oneof(
            // Missing required fields
            fc.record({
                name: fc.constant(undefined),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.constant(undefined),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.constant(undefined),
            }), 
            // Empty string fields
            fc.record({
                name: fc.constant(''),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.constant(''),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), 
            // Whitespace-only fields
            fc.record({
                name: fc.string().filter(s => s.trim() === '' && s.length > 0),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.string().filter(s => s.trim() === '' && s.length > 0),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), 
            // Wrong types
            fc.record({
                name: fc.integer(),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.integer(),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }), fc.record({
                name: fc.string({ minLength: 1 }),
                version: fc.string({ minLength: 1 }),
                schema_definition: fc.oneof(fc.string(), fc.integer(), fc.boolean(), fc.constant(null)),
            }), 
            // Invalid metadata
            fc.record({
                name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
                metadata: fc.oneof(fc.string(), fc.integer(), fc.boolean()),
            }), fc.record({
                name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
                metadata: fc.record({
                    description: fc.integer(),
                }),
            }), fc.record({
                name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
                metadata: fc.record({
                    tags: fc.string(), // Should be array, not string
                }),
            }), fc.record({
                name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
                metadata: fc.record({
                    author: fc.integer(),
                }),
            })), async (invalidRequest) => {
                // Mock repository to avoid duplicate checks
                mockRepository.findByNameAndVersion.mockResolvedValue(null);
                // The service should reject the invalid request with appropriate error messages
                await (0, globals_1.expect)(schemaService.createSchema(invalidRequest))
                    .rejects
                    .toThrow();
                try {
                    await schemaService.createSchema(invalidRequest);
                    // If we reach here, the test should fail
                    (0, globals_1.expect)(true).toBe(false);
                }
                catch (error) {
                    // Verify that the error is thrown (any error type is acceptable for invalid requests)
                    (0, globals_1.expect)(error).toBeDefined();
                    (0, globals_1.expect)(error.message).toBeDefined();
                    (0, globals_1.expect)(typeof error.message).toBe('string');
                    (0, globals_1.expect)(error.message.length).toBeGreaterThan(0);
                    // If it's a SchemaValidationError, verify it has proper structure
                    if (error.name === 'SchemaValidationError') {
                        (0, globals_1.expect)(error.errors).toBeDefined();
                        (0, globals_1.expect)(Array.isArray(error.errors)).toBe(true);
                        (0, globals_1.expect)(error.errors.length).toBeGreaterThan(0);
                        // Verify error messages are descriptive
                        error.errors.forEach((errorMsg) => {
                            (0, globals_1.expect)(typeof errorMsg).toBe('string');
                            (0, globals_1.expect)(errorMsg.length).toBeGreaterThan(0);
                        });
                    }
                }
            }), { numRuns: 100 });
        });
        (0, globals_1.it)('should accept valid requests and not throw validation errors', async () => {
            await fc.assert(fc.asyncProperty(
            // Generate valid request structures
            fc.record({
                name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
                version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
                schema_definition: fc.jsonValue({ maxDepth: 3 }).filter(val => val !== null && typeof val === 'object'),
                metadata: fc.option(fc.record({
                    description: fc.option(fc.string(), { nil: undefined }),
                    tags: fc.option(fc.array(fc.string()), { nil: undefined }),
                    author: fc.option(fc.string(), { nil: undefined }),
                }), { nil: undefined }),
            }), fc.uuid(), async (validRequest, schemaId) => {
                // Mock successful repository operations
                const mockCreatedSchema = {
                    id: schemaId,
                    name: validRequest.name,
                    version: validRequest.version,
                    schema_definition: validRequest.schema_definition,
                    created_at: new Date(),
                    updated_at: new Date(),
                    metadata: validRequest.metadata,
                };
                mockRepository.findByNameAndVersion.mockResolvedValue(null);
                mockRepository.create.mockResolvedValue(mockCreatedSchema);
                // Valid requests should not throw validation errors
                const result = await schemaService.createSchema(validRequest);
                // Verify the request was processed successfully
                (0, globals_1.expect)(result).toBeDefined();
                (0, globals_1.expect)(result.id).toBe(schemaId);
                (0, globals_1.expect)(result.name).toBe(validRequest.name);
                (0, globals_1.expect)(result.version).toBe(validRequest.version);
                (0, globals_1.expect)(result.schema_definition).toEqual(validRequest.schema_definition);
            }), { numRuns: 100 });
        });
        (0, globals_1.it)('should validate ID parameters for retrieval operations', async () => {
            await fc.assert(fc.asyncProperty(
            // Generate invalid ID values
            fc.oneof(fc.constant(''), fc.constant('   '), fc.constant(null), fc.constant(undefined), fc.integer(), fc.boolean(), fc.record({}), fc.array(fc.string())), async (invalidId) => {
                // Invalid IDs should be rejected with appropriate error messages
                await (0, globals_1.expect)(schemaService.getSchemaById(invalidId))
                    .rejects
                    .toThrow();
                await (0, globals_1.expect)(schemaService.updateSchema(invalidId, { name: 'test' }))
                    .rejects
                    .toThrow();
                await (0, globals_1.expect)(schemaService.deleteSchema(invalidId))
                    .rejects
                    .toThrow();
                try {
                    await schemaService.getSchemaById(invalidId);
                    (0, globals_1.expect)(true).toBe(false); // Should not reach here
                }
                catch (error) {
                    // Verify that an error is thrown for invalid IDs
                    (0, globals_1.expect)(error).toBeDefined();
                    (0, globals_1.expect)(error.message).toBeDefined();
                    (0, globals_1.expect)(typeof error.message).toBe('string');
                    (0, globals_1.expect)(error.message.length).toBeGreaterThan(0);
                    // If it's a SchemaValidationError, verify it has the expected message
                    if (error.name === 'SchemaValidationError') {
                        (0, globals_1.expect)(error.errors).toContain('Schema ID must be a non-empty string');
                    }
                }
            }), { numRuns: 50 });
        });
    });
});
//# sourceMappingURL=SchemaService.property.test.js.map
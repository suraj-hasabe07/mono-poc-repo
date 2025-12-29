import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import * as fc from 'fast-check';
import { SchemaService, CreateSchemaRequest } from '../SchemaService';
import { SchemaRepository } from '../../repositories/SchemaRepository';
import { ConfigProcessor } from '../../config/ConfigProcessor';
import { DatabaseConnection } from '../../database/DatabaseConnection';
import { BusinessObjectSchema } from '../../models/BusinessObjectSchema';

/**
 * **Feature: dynamic-data-schema-management, Property 4: Interface Consistency**
 * **Validates: Requirements 1.5**
 * 
 * For any schema operation, the runtime behavior should conform exactly to the contracts 
 * defined in the generated backend interfaces
 */

describe('SchemaService Property Tests', () => {
  let schemaService: SchemaService;
  let mockRepository: jest.Mocked<SchemaRepository>;
  let mockConfigProcessor: jest.Mocked<ConfigProcessor>;

  beforeEach(() => {
    // Create mock repository
    mockRepository = {
      create: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      findAll: jest.fn(),
      findByNameAndVersion: jest.fn(),
    } as any;

    // Create mock config processor
    mockConfigProcessor = {
      loadConfig: jest.fn(),
      generateCRUDOperations: jest.fn(),
      validateSchemaDefinitionFlexibility: jest.fn(),
      getEntityConfig: jest.fn(),
    } as any;

    // Set up default mock behaviors for interface consistency
    mockConfigProcessor.validateSchemaDefinitionFlexibility.mockReturnValue(true);
    mockConfigProcessor.generateCRUDOperations.mockReturnValue({
      create: jest.fn(),
      read: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    });

    schemaService = new SchemaService(mockRepository, mockConfigProcessor);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Property 4: Interface Consistency', () => {
    it('should maintain interface consistency for all schema operations', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate arbitrary schema requests with valid JSON objects (no metadata to avoid complexity)
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            schema_definition: fc.jsonValue({ maxDepth: 3 }).filter(val => val !== null && typeof val === 'object'),
          }),
          fc.uuid(),
          async (schemaRequest: CreateSchemaRequest, schemaId: string) => {
            // Mock repository responses to simulate successful operations
            const mockCreatedSchema: BusinessObjectSchema = {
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
            expect(created).toHaveProperty('id');
            expect(created).toHaveProperty('name', schemaRequest.name);
            expect(created).toHaveProperty('version', schemaRequest.version);
            expect(created).toHaveProperty('schema_definition');
            expect(created).toHaveProperty('created_at');
            expect(created).toHaveProperty('updated_at');
            
            // Verify schema_definition is treated as flexible object (Requirements 1.2)
            expect(typeof created.schema_definition).toBe('object');
            expect(created.schema_definition).toEqual(schemaRequest.schema_definition);

            // Test READ operation interface consistency
            const retrieved = await schemaService.getSchemaById(schemaId);
            expect(retrieved).not.toBeNull();
            expect(retrieved).toMatchObject({
              id: schemaId,
              name: schemaRequest.name,
              version: schemaRequest.version,
              schema_definition: schemaRequest.schema_definition,
            });

            // Test UPDATE operation interface consistency
            const updateRequest = { name: schemaRequest.name + '_updated' };
            const updated = await schemaService.updateSchema(schemaId, updateRequest);
            expect(updated).not.toBeNull();
            expect(updated).toHaveProperty('id', schemaId);

            // Test DELETE operation interface consistency
            const deleted = await schemaService.deleteSchema(schemaId);
            expect(typeof deleted).toBe('boolean');

            // Test LIST operation interface consistency
            const allSchemas = await schemaService.getAllSchemas();
            expect(Array.isArray(allSchemas)).toBe(true);
            allSchemas.forEach(schema => {
              expect(schema).toHaveProperty('id');
              expect(schema).toHaveProperty('name');
              expect(schema).toHaveProperty('version');
              expect(schema).toHaveProperty('schema_definition');
              expect(schema).toHaveProperty('created_at');
              expect(schema).toHaveProperty('updated_at');
            });

            // Verify interface consistency validation was called
            expect(mockConfigProcessor.validateSchemaDefinitionFlexibility).toHaveBeenCalledWith('BusinessObjectSchema');
            expect(mockConfigProcessor.generateCRUDOperations).toHaveBeenCalledWith('BusinessObjectSchema');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should enforce interface constraints when configuration is invalid', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            schema_definition: fc.jsonValue({ maxDepth: 2 }).filter(val => val !== null && typeof val === 'object'),
          }),
          async (schemaRequest: CreateSchemaRequest) => {
            // Test when schema_definition flexibility is not supported
            mockConfigProcessor.validateSchemaDefinitionFlexibility.mockReturnValue(false);
            mockRepository.findByNameAndVersion.mockResolvedValue(null);

            await expect(schemaService.createSchema(schemaRequest))
              .rejects
              .toThrow('Configuration does not support flexible schema definitions');

            // Test when CRUD operations are not properly configured
            mockConfigProcessor.validateSchemaDefinitionFlexibility.mockReturnValue(true);
            mockConfigProcessor.generateCRUDOperations.mockReturnValue(null);

            await expect(schemaService.createSchema(schemaRequest))
              .rejects
              .toThrow('CRUD operations not properly configured for BusinessObjectSchema');
          }
        ),
        { numRuns: 50 }
      );
    });

    it('should maintain type safety for schema_definition as flexible object', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }).filter(s => s.trim().length > 0),
            version: fc.string({ minLength: 1, maxLength: 50 }).filter(s => s.trim().length > 0),
            schema_definition: fc.oneof(
              fc.jsonValue({ maxDepth: 3 }).filter(val => val !== null && typeof val === 'object'),
              fc.record({
                nested: fc.jsonValue({ maxDepth: 2 }).filter(val => val !== null && typeof val === 'object'),
                array: fc.array(fc.integer()),
                string: fc.string(),
                number: fc.float().filter(n => Number.isFinite(n) && !Object.is(n, -0)),
                boolean: fc.boolean(),
              })
            ),
          }),
          async (schemaRequest: CreateSchemaRequest) => {
            const mockCreatedSchema: BusinessObjectSchema = {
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
            expect(typeof created.schema_definition).toBe('object');
            expect(created.schema_definition).toEqual(schemaRequest.schema_definition);

            // Verify that the interface allows any valid JSON object structure
            const serialized = JSON.stringify(created.schema_definition);
            const deserialized = JSON.parse(serialized);
            expect(deserialized).toEqual(schemaRequest.schema_definition);
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 7: Request Validation', () => {
    /**
     * **Feature: dynamic-data-schema-management, Property 7: Request Validation**
     * **Validates: Requirements 3.2**
     * 
     * For any API request, the system should properly validate the request format 
     * and reject invalid requests with appropriate error messages
     */
    it('should properly validate request format and reject invalid requests', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate invalid request structures
          fc.oneof(
            // Missing required fields
            fc.record({
              name: fc.constant(undefined),
              version: fc.string({ minLength: 1 }),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }),
              version: fc.constant(undefined),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }),
              version: fc.string({ minLength: 1 }),
              schema_definition: fc.constant(undefined),
            }),
            // Empty string fields
            fc.record({
              name: fc.constant(''),
              version: fc.string({ minLength: 1 }),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }),
              version: fc.constant(''),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            // Whitespace-only fields
            fc.record({
              name: fc.string().filter(s => s.trim() === '' && s.length > 0),
              version: fc.string({ minLength: 1 }),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }),
              version: fc.string().filter(s => s.trim() === '' && s.length > 0),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            // Wrong types
            fc.record({
              name: fc.integer(),
              version: fc.string({ minLength: 1 }),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }),
              version: fc.integer(),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
            }),
            fc.record({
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
            }),
            fc.record({
              name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
              version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
              metadata: fc.record({
                description: fc.integer(),
              }),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
              version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
              metadata: fc.record({
                tags: fc.string(), // Should be array, not string
              }),
            }),
            fc.record({
              name: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
              version: fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
              schema_definition: fc.jsonValue().filter(val => val !== null && typeof val === 'object'),
              metadata: fc.record({
                author: fc.integer(),
              }),
            })
          ),
          async (invalidRequest: any) => {
            // Mock repository to avoid duplicate checks
            mockRepository.findByNameAndVersion.mockResolvedValue(null);

            // The service should reject the invalid request with appropriate error messages
            await expect(schemaService.createSchema(invalidRequest))
              .rejects
              .toThrow();

            try {
              await schemaService.createSchema(invalidRequest);
              // If we reach here, the test should fail
              expect(true).toBe(false);
            } catch (error: any) {
              // Verify that the error is thrown (any error type is acceptable for invalid requests)
              expect(error).toBeDefined();
              expect(error.message).toBeDefined();
              expect(typeof error.message).toBe('string');
              expect(error.message.length).toBeGreaterThan(0);
              
              // If it's a SchemaValidationError, verify it has proper structure
              if (error.name === 'SchemaValidationError') {
                expect(error.errors).toBeDefined();
                expect(Array.isArray(error.errors)).toBe(true);
                expect(error.errors.length).toBeGreaterThan(0);
                
                // Verify error messages are descriptive
                error.errors.forEach((errorMsg: string) => {
                  expect(typeof errorMsg).toBe('string');
                  expect(errorMsg.length).toBeGreaterThan(0);
                });
              }
            }
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should accept valid requests and not throw validation errors', async () => {
      await fc.assert(
        fc.asyncProperty(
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
          }),
          fc.uuid(),
          async (validRequest: CreateSchemaRequest, schemaId: string) => {
            // Mock successful repository operations
            const mockCreatedSchema: BusinessObjectSchema = {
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
            expect(result).toBeDefined();
            expect(result.id).toBe(schemaId);
            expect(result.name).toBe(validRequest.name);
            expect(result.version).toBe(validRequest.version);
            expect(result.schema_definition).toEqual(validRequest.schema_definition);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate ID parameters for retrieval operations', async () => {
      await fc.assert(
        fc.asyncProperty(
          // Generate invalid ID values
          fc.oneof(
            fc.constant(''),
            fc.constant('   '),
            fc.constant(null),
            fc.constant(undefined),
            fc.integer(),
            fc.boolean(),
            fc.record({}),
            fc.array(fc.string())
          ),
          async (invalidId: any) => {
            // Invalid IDs should be rejected with appropriate error messages
            await expect(schemaService.getSchemaById(invalidId))
              .rejects
              .toThrow();

            await expect(schemaService.updateSchema(invalidId, { name: 'test' }))
              .rejects
              .toThrow();

            await expect(schemaService.deleteSchema(invalidId))
              .rejects
              .toThrow();

            try {
              await schemaService.getSchemaById(invalidId);
              expect(true).toBe(false); // Should not reach here
            } catch (error: any) {
              // Verify that an error is thrown for invalid IDs
              expect(error).toBeDefined();
              expect(error.message).toBeDefined();
              expect(typeof error.message).toBe('string');
              expect(error.message.length).toBeGreaterThan(0);
              
              // If it's a SchemaValidationError, verify it has the expected message
              if (error.name === 'SchemaValidationError') {
                expect(error.errors).toContain('Schema ID must be a non-empty string');
              }
            }
          }
        ),
        { numRuns: 50 }
      );
    });
  });
});
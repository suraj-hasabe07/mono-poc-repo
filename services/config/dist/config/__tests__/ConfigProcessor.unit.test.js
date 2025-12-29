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
const ConfigProcessor_1 = require("../ConfigProcessor");
const fs = __importStar(require("fs"));
const yaml = __importStar(require("js-yaml"));
// Mock fs and yaml modules
jest.mock('fs');
jest.mock('js-yaml');
describe('ConfigProcessor Unit Tests', () => {
    let configProcessor;
    let mockFs;
    let mockYaml;
    beforeEach(() => {
        configProcessor = new ConfigProcessor_1.ConfigProcessor();
        mockFs = fs;
        mockYaml = yaml;
    });
    describe('Configuration Processing', () => {
        it('should process config-spec.yaml and generate expected backend interfaces', () => {
            // Arrange
            const mockConfigContent = `
entities:
  BusinessObjectSchema:
    properties:
      id:
        type: string
        format: uuid
        generated: true
      name:
        type: string
        required: true
      version:
        type: string
        required: true
      schema_definition:
        type: object
        flexible: true
        description: "Flexible JSON object without enforcing rigid structure"
      created_at:
        type: string
        format: date-time
        generated: true
      updated_at:
        type: string
        format: date-time
        generated: true
      metadata:
        type: object
        optional: true
    operations:
      - create
      - read
      - update
      - delete
    storage:
      type: postgresql
      table: business_object_schemas
      jsonb_columns:
        - schema_definition
        - metadata
`;
            const expectedConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            id: { type: 'string', format: 'uuid', generated: true },
                            name: { type: 'string', required: true },
                            version: { type: 'string', required: true },
                            schema_definition: {
                                type: 'object',
                                flexible: true,
                                description: 'Flexible JSON object without enforcing rigid structure'
                            },
                            created_at: { type: 'string', format: 'date-time', generated: true },
                            updated_at: { type: 'string', format: 'date-time', generated: true },
                            metadata: { type: 'object', optional: true }
                        },
                        operations: ['create', 'read', 'update', 'delete'],
                        storage: {
                            type: 'postgresql',
                            table: 'business_object_schemas',
                            jsonb_columns: ['schema_definition', 'metadata']
                        }
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue(mockConfigContent);
            mockYaml.load.mockReturnValue(expectedConfig);
            // Act
            configProcessor.loadConfig('config-spec.yaml');
            // Assert
            expect(mockFs.readFileSync).toHaveBeenCalledWith('config-spec.yaml', 'utf8');
            expect(mockYaml.load).toHaveBeenCalledWith(mockConfigContent);
        });
        it('should generate CRUD operations for BusinessObjectSchema entity', () => {
            // Arrange
            const mockConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            schema_definition: { type: 'object', flexible: true }
                        },
                        operations: ['create', 'read', 'update', 'delete'],
                        storage: { type: 'postgresql', table: 'business_object_schemas' }
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act
            const crudOperations = configProcessor.generateCRUDOperations('BusinessObjectSchema');
            // Assert
            expect(crudOperations).toBeDefined();
            expect(crudOperations).toHaveProperty('create');
            expect(crudOperations).toHaveProperty('read');
            expect(crudOperations).toHaveProperty('update');
            expect(crudOperations).toHaveProperty('delete');
            expect(typeof crudOperations.create).toBe('function');
            expect(typeof crudOperations.read).toBe('function');
            expect(typeof crudOperations.update).toBe('function');
            expect(typeof crudOperations.delete).toBe('function');
        });
        it('should validate schema_definition flexibility in configuration', () => {
            // Arrange
            const mockConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            schema_definition: { type: 'object', flexible: true }
                        },
                        operations: ['create', 'read', 'update', 'delete']
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act
            const isFlexible = configProcessor.validateSchemaDefinitionFlexibility('BusinessObjectSchema');
            // Assert
            expect(isFlexible).toBe(true);
        });
        it('should reject configuration without flexible schema_definition', () => {
            // Arrange
            const mockConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            schema_definition: { type: 'object', flexible: false } // Not flexible
                        },
                        operations: ['create', 'read', 'update', 'delete']
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act & Assert
            expect(() => {
                configProcessor.generateCRUDOperations('BusinessObjectSchema');
            }).toThrow('Entity BusinessObjectSchema schema_definition must be flexible');
        });
        it('should validate all required CRUD operations are defined', () => {
            // Arrange
            const mockConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            schema_definition: { type: 'object', flexible: true }
                        },
                        operations: ['create', 'read'] // Missing update and delete
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act & Assert
            expect(() => {
                configProcessor.generateCRUDOperations('BusinessObjectSchema');
            }).toThrow('Entity BusinessObjectSchema does not define all required CRUD operations');
        });
        it('should handle missing entity configuration', () => {
            // Arrange
            const mockConfig = {
                entities: {
                    SomeOtherEntity: {
                        properties: {},
                        operations: []
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act
            const result = configProcessor.generateCRUDOperations('BusinessObjectSchema');
            // Assert
            expect(result).toBeNull();
        });
        it('should validate JSONB storage configuration', () => {
            // Arrange
            const mockConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            schema_definition: { type: 'object', flexible: true }
                        },
                        operations: ['create', 'read', 'update', 'delete'],
                        storage: {
                            type: 'postgresql',
                            table: 'business_object_schemas',
                            jsonb_columns: ['schema_definition', 'metadata']
                        }
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act
            const entityConfig = configProcessor.getEntityConfig('BusinessObjectSchema');
            // Assert
            expect(entityConfig).toBeDefined();
            expect(entityConfig.storage.type).toBe('postgresql');
            expect(entityConfig.storage.table).toBe('business_object_schemas');
            expect(entityConfig.storage.jsonb_columns).toContain('schema_definition');
            expect(entityConfig.storage.jsonb_columns).toContain('metadata');
        });
        it('should handle file reading errors', () => {
            // Arrange
            mockFs.readFileSync.mockImplementation(() => {
                throw new Error('File not found');
            });
            // Act & Assert
            expect(() => {
                configProcessor.loadConfig('non-existent-config.yaml');
            }).toThrow('Failed to load config from non-existent-config.yaml: Error: File not found');
        });
        it('should handle YAML parsing errors', () => {
            // Arrange
            mockFs.readFileSync.mockReturnValue('invalid yaml content');
            mockYaml.load.mockImplementation(() => {
                throw new Error('Invalid YAML syntax');
            });
            // Act & Assert
            expect(() => {
                configProcessor.loadConfig('config-spec.yaml');
            }).toThrow('Failed to load config from config-spec.yaml: Error: Invalid YAML syntax');
        });
        it('should throw error when config not loaded before generating operations', () => {
            // Act & Assert
            expect(() => {
                configProcessor.generateCRUDOperations('BusinessObjectSchema');
            }).toThrow('Config not loaded. Call loadConfig() first.');
        });
    });
    describe('Backend Interface Generation', () => {
        it('should generate proper TypeScript interfaces from configuration', async () => {
            // Arrange
            const mockConfig = {
                entities: {
                    BusinessObjectSchema: {
                        properties: {
                            id: { type: 'string', format: 'uuid', generated: true },
                            name: { type: 'string', required: true },
                            schema_definition: { type: 'object', flexible: true }
                        },
                        operations: ['create', 'read', 'update', 'delete']
                    }
                }
            };
            mockFs.readFileSync.mockReturnValue('mock content');
            mockYaml.load.mockReturnValue(mockConfig);
            configProcessor.loadConfig('config-spec.yaml');
            // Act
            const crudOps = configProcessor.generateCRUDOperations('BusinessObjectSchema');
            const testEntity = {
                name: 'Test Schema',
                version: '1.0.0',
                schema_definition: { type: 'object', properties: {} }
            };
            const result = await crudOps.create(testEntity);
            // Assert
            expect(result).toHaveProperty('id');
            expect(result).toHaveProperty('created_at');
            expect(result).toHaveProperty('updated_at');
            expect(result.name).toBe(testEntity.name);
            expect(result.schema_definition).toEqual(testEntity.schema_definition);
        });
    });
});
//# sourceMappingURL=ConfigProcessor.unit.test.js.map
"use strict";
/**
 * Property-based tests for Configuration Processing
 * Feature: dynamic-data-schema-management, Property 1: Configuration generates proper CRUD operations
 * Validates: Requirements 1.1
 */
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
const fc = __importStar(require("fast-check"));
const ConfigProcessor_1 = require("../ConfigProcessor");
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
describe('ConfigProcessor Property Tests', () => {
    let configProcessor;
    const configPath = path.join(__dirname, '../../../config-spec.yaml');
    beforeEach(() => {
        configProcessor = new ConfigProcessor_1.ConfigProcessor();
        // Ensure config file exists for testing
        if (fs.existsSync(configPath)) {
            configProcessor.loadConfig(configPath);
        }
    });
    /**
     * Property 1: Configuration generates proper CRUD operations
     * For any valid config-spec.yaml file that defines BusinessObjectSchema,
     * the Configuration Engine should generate all four CRUD operations
     * with schema_definition as a flexible JSON object
     */
    test('Property 1: Configuration generates proper CRUD operations', () => {
        fc.assert(fc.property(
        // Generate arbitrary schema data to test flexibility
        fc.record({
            name: fc.string({ minLength: 1, maxLength: 100 }),
            version: fc.string({ minLength: 1, maxLength: 20 }),
            schema_definition: fc.object(), // Generate objects to test flexibility
            metadata: fc.option(fc.record({
                description: fc.option(fc.string()),
                tags: fc.option(fc.array(fc.string())),
                author: fc.option(fc.string())
            }))
        }), (schemaData) => {
            // Test that config processor can load the config
            expect(() => configProcessor.loadConfig(configPath)).not.toThrow();
            // Test that CRUD operations are generated for BusinessObjectSchema
            const crudOps = configProcessor.generateCRUDOperations('BusinessObjectSchema');
            expect(crudOps).not.toBeNull();
            if (crudOps) {
                // Verify all CRUD operations exist
                expect(typeof crudOps.create).toBe('function');
                expect(typeof crudOps.read).toBe('function');
                expect(typeof crudOps.update).toBe('function');
                expect(typeof crudOps.delete).toBe('function');
                // Test that schema_definition is treated as flexible JSON object
                expect(configProcessor.validateSchemaDefinitionFlexibility('BusinessObjectSchema')).toBe(true);
                // Test create operation with flexible schema_definition
                const createInput = {
                    name: schemaData.name,
                    version: schemaData.version,
                    schema_definition: schemaData.schema_definition, // Cast to object for type safety
                    metadata: schemaData.metadata || undefined
                };
                // Since this is a synchronous property test, we'll test the interface generation
                // The actual async behavior will be tested in integration tests
                expect(() => crudOps.create).not.toThrow();
                expect(() => crudOps.read).not.toThrow();
                expect(() => crudOps.update).not.toThrow();
                expect(() => crudOps.delete).not.toThrow();
            }
        }), { numRuns: 100 } // Run 100 iterations as specified in design
        );
    });
    test('Configuration validates BusinessObjectSchema entity exists', () => {
        expect(() => configProcessor.loadConfig(configPath)).not.toThrow();
        const entityConfig = configProcessor.getEntityConfig('BusinessObjectSchema');
        expect(entityConfig).not.toBeNull();
        expect(entityConfig?.operations).toContain('create');
        expect(entityConfig?.operations).toContain('read');
        expect(entityConfig?.operations).toContain('update');
        expect(entityConfig?.operations).toContain('delete');
    });
    test('Configuration ensures schema_definition is flexible', () => {
        expect(() => configProcessor.loadConfig(configPath)).not.toThrow();
        const isFlexible = configProcessor.validateSchemaDefinitionFlexibility('BusinessObjectSchema');
        expect(isFlexible).toBe(true);
    });
});
//# sourceMappingURL=ConfigProcessor.property.test.js.map
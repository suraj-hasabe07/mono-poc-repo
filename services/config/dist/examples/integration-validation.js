"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.IntegrationValidator = void 0;
// Integration validation for Dynamic Data Schema Management system
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables from .env file
dotenv_1.default.config();
const server_1 = require("../server");
const DatabaseInitializer_1 = require("../database/DatabaseInitializer");
const SchemaService_1 = require("../services/SchemaService");
const SchemaRepository_1 = require("../repositories/SchemaRepository");
const DatabaseConnection_1 = require("../database/DatabaseConnection");
const ConfigProcessor_1 = require("../config/ConfigProcessor");
class IntegrationValidator {
    constructor() {
        this.results = [];
        // Initialize components after database setup
    }
    async initializeComponents() {
        // Reset singleton for testing
        DatabaseConnection_1.DatabaseConnection.instance = null;
        // Set up database configuration
        const dbConfig = {
            host: process.env.DB_HOST || 'localhost',
            port: parseInt(process.env.DB_PORT || '5432'),
            database: process.env.DB_NAME || 'dynamic_schema_test',
            username: process.env.DB_USER || 'postgres',
            password: process.env.DB_PASSWORD || 'password',
            maxConnections: 10,
            connectionTimeoutMillis: 5000,
            idleTimeoutMillis: 30000
        };
        this.dbConnection = DatabaseConnection_1.DatabaseConnection.getInstance(dbConfig);
        const schemaRepository = new SchemaRepository_1.SchemaRepository(this.dbConnection);
        this.schemaService = new SchemaService_1.SchemaService(schemaRepository);
        this.server = new server_1.Server();
    }
    async runValidation() {
        console.log('🚀 Starting comprehensive integration validation...\n');
        try {
            // Initialize components and database
            await this.initializeComponents();
            await this.initializeDatabase();
            // Run validation tests
            await this.validateConfigProcessing();
            await this.validateComplexSchemaStorage();
            await this.validateDataIntegrity();
            await this.validatePerformance();
            await this.validateErrorHandling();
            await this.validateConcurrentOperations();
            await this.validateUnicodeHandling();
            await this.validateBackendInterfaceCompliance();
            // Print results
            this.printResults();
            return this.results;
        }
        catch (error) {
            console.error('❌ Integration validation failed:', error);
            throw error;
        }
    }
    async initializeDatabase() {
        const startTime = Date.now();
        try {
            const dbInitializer = new DatabaseInitializer_1.DatabaseInitializer();
            await dbInitializer.initialize();
            this.addResult('Database Initialization', true, Date.now() - startTime);
            console.log('✅ Database initialized successfully');
        }
        catch (error) {
            this.addResult('Database Initialization', false, Date.now() - startTime, undefined, error.message);
            throw error;
        }
    }
    async validateConfigProcessing() {
        const startTime = Date.now();
        try {
            const configProcessor = new ConfigProcessor_1.ConfigProcessor();
            configProcessor.loadConfig('config-spec.yaml');
            // Validate that config defines BusinessObjectSchema operations
            const entityConfig = configProcessor.getEntityConfig('BusinessObjectSchema');
            if (!entityConfig) {
                throw new Error('BusinessObjectSchema entity not found in config');
            }
            const requiredOperations = ['create', 'read', 'update', 'delete'];
            const hasAllOperations = requiredOperations.every(op => entityConfig.operations.includes(op));
            if (!hasAllOperations) {
                throw new Error('Config does not define all required CRUD operations for BusinessObjectSchema');
            }
            // Validate schema_definition flexibility
            const isFlexible = configProcessor.validateSchemaDefinitionFlexibility('BusinessObjectSchema');
            if (!isFlexible) {
                throw new Error('schema_definition is not configured as flexible');
            }
            this.addResult('Configuration Processing', true, Date.now() - startTime, {
                operationsCount: entityConfig.operations.length,
                hasRequiredOperations: true,
                schemaDefinitionFlexible: isFlexible
            });
            console.log('✅ Configuration processing validated');
        }
        catch (error) {
            this.addResult('Configuration Processing', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Configuration processing failed:', error.message);
        }
    }
    async validateComplexSchemaStorage() {
        const startTime = Date.now();
        try {
            // Create a complex nested schema
            const complexSchema = {
                name: "ComplexB2BSchema",
                version: "2.1.0",
                schema_definition: {
                    type: "object",
                    properties: {
                        customer: {
                            type: "object",
                            properties: {
                                id: { type: "string", pattern: "^CUST-[0-9]{6}$" },
                                profile: {
                                    type: "object",
                                    properties: {
                                        personalInfo: {
                                            type: "object",
                                            properties: {
                                                firstName: { type: "string", minLength: 1 },
                                                lastName: { type: "string", minLength: 1 },
                                                dateOfBirth: { type: "string", format: "date" },
                                                addresses: {
                                                    type: "array",
                                                    items: {
                                                        type: "object",
                                                        properties: {
                                                            type: { type: "string", enum: ["home", "work", "billing"] },
                                                            street: { type: "string" },
                                                            city: { type: "string" },
                                                            country: { type: "string" },
                                                            coordinates: {
                                                                type: "object",
                                                                properties: {
                                                                    latitude: { type: "number", minimum: -90, maximum: 90 },
                                                                    longitude: { type: "number", minimum: -180, maximum: 180 }
                                                                }
                                                            }
                                                        },
                                                        required: ["type", "street", "city", "country"]
                                                    }
                                                }
                                            },
                                            required: ["firstName", "lastName"]
                                        },
                                        preferences: {
                                            type: "object",
                                            properties: {
                                                communication: {
                                                    type: "object",
                                                    properties: {
                                                        email: { type: "boolean" },
                                                        sms: { type: "boolean" },
                                                        phone: { type: "boolean" }
                                                    }
                                                },
                                                privacy: {
                                                    type: "object",
                                                    properties: {
                                                        dataSharing: { type: "boolean" },
                                                        analytics: { type: "boolean" },
                                                        marketing: { type: "boolean" }
                                                    }
                                                }
                                            }
                                        }
                                    },
                                    required: ["personalInfo"]
                                }
                            },
                            required: ["id", "profile"]
                        },
                        orders: {
                            type: "array",
                            items: {
                                type: "object",
                                properties: {
                                    orderId: { type: "string" },
                                    items: {
                                        type: "array",
                                        items: {
                                            type: "object",
                                            properties: {
                                                productId: { type: "string" },
                                                quantity: { type: "integer", minimum: 1 },
                                                price: { type: "number", minimum: 0 },
                                                metadata: {
                                                    type: "object",
                                                    additionalProperties: true
                                                }
                                            },
                                            required: ["productId", "quantity", "price"]
                                        }
                                    },
                                    total: { type: "number", minimum: 0 },
                                    currency: { type: "string", pattern: "^[A-Z]{3}$" }
                                },
                                required: ["orderId", "items", "total", "currency"]
                            }
                        }
                    },
                    required: ["customer"]
                },
                metadata: {
                    description: "Complex B2B customer and order schema with deep nesting",
                    author: "Integration Team",
                    tags: ["b2b", "customer", "orders", "complex"],
                    version_history: [
                        { version: "1.0.0", changes: "Initial version" },
                        { version: "2.0.0", changes: "Added order support" },
                        { version: "2.1.0", changes: "Enhanced address and preference handling" }
                    ]
                }
            };
            // Store the complex schema
            const storedSchema = await this.schemaService.createSchema(complexSchema);
            // Retrieve and validate
            const retrievedSchema = await this.schemaService.getSchemaById(storedSchema.id);
            // Deep comparison
            const isIdentical = JSON.stringify(complexSchema.schema_definition) ===
                JSON.stringify(retrievedSchema?.schema_definition);
            if (!isIdentical) {
                throw new Error('Complex schema storage/retrieval failed - data mismatch');
            }
            this.addResult('Complex Schema Storage', true, Date.now() - startTime, {
                schemaId: storedSchema.id,
                nestedLevels: this.countNestedLevels(complexSchema.schema_definition),
                propertiesCount: this.countProperties(complexSchema.schema_definition)
            });
            console.log('✅ Complex schema storage validated');
        }
        catch (error) {
            this.addResult('Complex Schema Storage', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Complex schema storage failed:', error.message);
        }
    }
    async validateDataIntegrity() {
        const startTime = Date.now();
        try {
            const testSchemas = [];
            // Create multiple schemas with different data types
            for (let i = 0; i < 5; i++) {
                const schema = {
                    name: `IntegrityTest${i}`,
                    version: "1.0.0",
                    schema_definition: {
                        type: "object",
                        properties: {
                            stringField: { type: "string", default: `test-${i}` },
                            numberField: { type: "number", default: Math.PI * i },
                            booleanField: { type: "boolean", default: i % 2 === 0 },
                            arrayField: {
                                type: "array",
                                items: { type: "number" },
                                default: Array.from({ length: i + 1 }, (_, idx) => idx * 2)
                            },
                            objectField: {
                                type: "object",
                                properties: {
                                    nested: { type: "string", default: `nested-${i}` }
                                }
                            }
                        }
                    }
                };
                const stored = await this.schemaService.createSchema(schema);
                testSchemas.push({ original: schema, stored });
            }
            // Validate all schemas maintain integrity
            let integrityFailures = 0;
            for (const { original, stored } of testSchemas) {
                const retrieved = await this.schemaService.getSchemaById(stored.id);
                if (JSON.stringify(original.schema_definition) !== JSON.stringify(retrieved?.schema_definition)) {
                    integrityFailures++;
                }
            }
            if (integrityFailures > 0) {
                throw new Error(`${integrityFailures} schemas failed integrity validation`);
            }
            this.addResult('Data Integrity', true, Date.now() - startTime, {
                schemasValidated: testSchemas.length,
                integrityFailures: 0
            });
            console.log('✅ Data integrity validated');
        }
        catch (error) {
            this.addResult('Data Integrity', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Data integrity validation failed:', error.message);
        }
    }
    async validatePerformance() {
        const startTime = Date.now();
        try {
            const performanceThresholds = {
                createSchema: 100, // ms
                retrieveSchema: 50, // ms
                largeSchemaSize: 1000 // properties
            };
            // Test create performance
            const createStart = Date.now();
            const largeSchema = this.generateLargeSchema(performanceThresholds.largeSchemaSize);
            const stored = await this.schemaService.createSchema(largeSchema);
            const createDuration = Date.now() - createStart;
            // Test retrieve performance
            const retrieveStart = Date.now();
            await this.schemaService.getSchemaById(stored.id);
            const retrieveDuration = Date.now() - retrieveStart;
            const performanceIssues = [];
            if (createDuration > performanceThresholds.createSchema) {
                performanceIssues.push(`Create took ${createDuration}ms (threshold: ${performanceThresholds.createSchema}ms)`);
            }
            if (retrieveDuration > performanceThresholds.retrieveSchema) {
                performanceIssues.push(`Retrieve took ${retrieveDuration}ms (threshold: ${performanceThresholds.retrieveSchema}ms)`);
            }
            if (performanceIssues.length > 0) {
                console.log('⚠️  Performance warnings:', performanceIssues.join(', '));
            }
            this.addResult('Performance Validation', true, Date.now() - startTime, {
                createDuration,
                retrieveDuration,
                schemaSize: performanceThresholds.largeSchemaSize,
                performanceIssues
            });
            console.log('✅ Performance validation completed');
        }
        catch (error) {
            this.addResult('Performance Validation', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Performance validation failed:', error.message);
        }
    }
    async validateErrorHandling() {
        const startTime = Date.now();
        try {
            const errorTests = [];
            // Test invalid schema creation
            try {
                await this.schemaService.createSchema({
                    name: "", // Invalid empty name
                    version: "1.0.0",
                    schema_definition: {}
                });
                errorTests.push({ test: 'Empty name', handled: false });
            }
            catch (error) {
                errorTests.push({ test: 'Empty name', handled: true, error: error.message });
            }
            // Test non-existent schema retrieval
            try {
                await this.schemaService.getSchemaById('non-existent-id');
                errorTests.push({ test: 'Non-existent ID', handled: false });
            }
            catch (error) {
                errorTests.push({ test: 'Non-existent ID', handled: true, error: error.message });
            }
            const unhandledErrors = errorTests.filter(test => !test.handled);
            if (unhandledErrors.length > 0) {
                throw new Error(`${unhandledErrors.length} error conditions were not properly handled`);
            }
            this.addResult('Error Handling', true, Date.now() - startTime, {
                errorTestsRun: errorTests.length,
                allErrorsHandled: true
            });
            console.log('✅ Error handling validated');
        }
        catch (error) {
            this.addResult('Error Handling', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Error handling validation failed:', error.message);
        }
    }
    async validateConcurrentOperations() {
        const startTime = Date.now();
        try {
            const concurrentOperations = 10;
            const promises = [];
            // Create multiple concurrent schema operations
            for (let i = 0; i < concurrentOperations; i++) {
                const schema = {
                    name: `ConcurrentTest${i}`,
                    version: "1.0.0",
                    schema_definition: {
                        type: "object",
                        properties: {
                            id: { type: "string", default: `concurrent-${i}` },
                            timestamp: { type: "number", default: Date.now() + i }
                        }
                    }
                };
                promises.push(this.schemaService.createSchema(schema));
            }
            // Wait for all operations to complete
            const results = await Promise.all(promises);
            // Validate all operations succeeded and data is consistent
            for (const result of results) {
                const retrieved = await this.schemaService.getSchemaById(result.id);
                if (!retrieved || retrieved.id !== result.id) {
                    throw new Error('Concurrent operation resulted in data inconsistency');
                }
            }
            this.addResult('Concurrent Operations', true, Date.now() - startTime, {
                concurrentOperations,
                allSucceeded: true
            });
            console.log('✅ Concurrent operations validated');
        }
        catch (error) {
            this.addResult('Concurrent Operations', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Concurrent operations validation failed:', error.message);
        }
    }
    async validateUnicodeHandling() {
        const startTime = Date.now();
        try {
            const unicodeSchema = {
                name: "UnicodeTest",
                version: "1.0.0",
                schema_definition: {
                    type: "object",
                    properties: {
                        emoji: { type: "string", default: "🚀🌟💫" },
                        chinese: { type: "string", default: "你好世界" },
                        arabic: { type: "string", default: "مرحبا بالعالم" },
                        russian: { type: "string", default: "Привет мир" },
                        japanese: { type: "string", default: "こんにちは世界" },
                        specialChars: { type: "string", default: "!@#$%^&*()_+-=[]{}|;':\",./<>?" },
                        unicode: { type: "string", default: "\u0048\u0065\u006C\u006C\u006F" }
                    }
                },
                metadata: {
                    description: "Testing Unicode and special character handling 🧪",
                    tags: ["unicode", "测试", "тест"]
                }
            };
            const stored = await this.schemaService.createSchema(unicodeSchema);
            const retrieved = await this.schemaService.getSchemaById(stored.id);
            // Validate Unicode preservation
            const originalJson = JSON.stringify(unicodeSchema.schema_definition);
            const retrievedJson = JSON.stringify(retrieved?.schema_definition);
            if (originalJson !== retrievedJson) {
                throw new Error('Unicode characters were not preserved correctly');
            }
            this.addResult('Unicode Handling', true, Date.now() - startTime, {
                unicodePreserved: true,
                schemaId: stored.id
            });
            console.log('✅ Unicode handling validated');
        }
        catch (error) {
            this.addResult('Unicode Handling', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Unicode handling validation failed:', error.message);
        }
    }
    async validateBackendInterfaceCompliance() {
        const startTime = Date.now();
        try {
            // Validate that the service implements the expected interface
            const requiredMethods = ['createSchema', 'getSchemaById', 'updateSchema', 'deleteSchema'];
            const missingMethods = [];
            for (const method of requiredMethods) {
                if (typeof this.schemaService[method] !== 'function') {
                    missingMethods.push(method);
                }
            }
            if (missingMethods.length > 0) {
                throw new Error(`Missing required interface methods: ${missingMethods.join(', ')}`);
            }
            // Test that methods return expected types
            const testSchema = {
                name: "InterfaceTest",
                version: "1.0.0",
                schema_definition: { type: "object", properties: {} }
            };
            const created = await this.schemaService.createSchema(testSchema);
            if (!created.id || typeof created.id !== 'string') {
                throw new Error('createSchema does not return object with string id');
            }
            const retrieved = await this.schemaService.getSchemaById(created.id);
            if (!retrieved || retrieved.id !== created.id) {
                throw new Error('getSchemaById does not return matching schema');
            }
            this.addResult('Backend Interface Compliance', true, Date.now() - startTime, {
                requiredMethodsPresent: true,
                returnTypesValid: true
            });
            console.log('✅ Backend interface compliance validated');
        }
        catch (error) {
            this.addResult('Backend Interface Compliance', false, Date.now() - startTime, undefined, error.message);
            console.log('❌ Backend interface compliance validation failed:', error.message);
        }
    }
    generateLargeSchema(propertyCount) {
        const properties = {};
        for (let i = 0; i < propertyCount; i++) {
            properties[`property${i}`] = {
                type: i % 4 === 0 ? 'string' : i % 4 === 1 ? 'number' : i % 4 === 2 ? 'boolean' : 'object',
                description: `Generated property ${i} for performance testing`
            };
        }
        return {
            name: "LargePerformanceSchema",
            version: "1.0.0",
            schema_definition: {
                type: "object",
                properties
            }
        };
    }
    countNestedLevels(obj, level = 0) {
        if (typeof obj !== 'object' || obj === null)
            return level;
        let maxLevel = level;
        for (const value of Object.values(obj)) {
            if (typeof value === 'object' && value !== null) {
                maxLevel = Math.max(maxLevel, this.countNestedLevels(value, level + 1));
            }
        }
        return maxLevel;
    }
    countProperties(obj) {
        if (typeof obj !== 'object' || obj === null)
            return 0;
        let count = Object.keys(obj).length;
        for (const value of Object.values(obj)) {
            if (typeof value === 'object' && value !== null) {
                count += this.countProperties(value);
            }
        }
        return count;
    }
    addResult(testName, passed, duration, details, error) {
        this.results.push({
            testName,
            passed,
            duration,
            details,
            error
        });
    }
    printResults() {
        console.log('\n📊 Integration Validation Results');
        console.log('================================');
        const passed = this.results.filter(r => r.passed).length;
        const total = this.results.length;
        const totalDuration = this.results.reduce((sum, r) => sum + r.duration, 0);
        console.log(`\nOverall: ${passed}/${total} tests passed (${((passed / total) * 100).toFixed(1)}%)`);
        console.log(`Total duration: ${totalDuration}ms\n`);
        for (const result of this.results) {
            const status = result.passed ? '✅' : '❌';
            console.log(`${status} ${result.testName} (${result.duration}ms)`);
            if (result.details) {
                console.log(`   Details: ${JSON.stringify(result.details)}`);
            }
            if (result.error) {
                console.log(`   Error: ${result.error}`);
            }
        }
        if (passed === total) {
            console.log('\n🎉 All integration tests passed! System is ready for production.');
        }
        else {
            console.log(`\n⚠️  ${total - passed} tests failed. Please review and fix issues before deployment.`);
        }
    }
}
exports.IntegrationValidator = IntegrationValidator;
// Run validation if this file is executed directly
if (require.main === module) {
    const validator = new IntegrationValidator();
    validator.runValidation()
        .then((results) => {
        const allPassed = results.every(r => r.passed);
        process.exit(allPassed ? 0 : 1);
    })
        .catch((error) => {
        console.error('Integration validation failed:', error);
        process.exit(1);
    });
}
//# sourceMappingURL=integration-validation.js.map
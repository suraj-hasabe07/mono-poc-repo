"use strict";
/**
 * Property-based tests for OpenAPI specification validation
 * **Feature: sdd-auth-management, Property 10: Request/response schema validation**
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
const fs = __importStar(require("fs"));
const yaml = __importStar(require("js-yaml"));
describe('OpenAPI Specification Validation', () => {
    let openApiSpec;
    beforeAll(() => {
        // Load the OpenAPI specification
        const specContent = fs.readFileSync('auth-spec.yaml', 'utf8');
        openApiSpec = yaml.load(specContent);
    });
    /**
     * **Feature: sdd-auth-management, Property 10: Request/response schema validation**
     * **Validates: Requirements 6.2**
     *
     * Property: For any API request or response, the system should enforce strict compliance with OpenAPI schema definitions
     */
    describe('Property 10: Request/response schema validation', () => {
        it('should validate that all request schemas are properly defined and complete', () => {
            fc.assert(fc.property(fc.constantFrom(...Object.keys(openApiSpec.paths)), fc.constantFrom('post', 'get', 'put', 'delete', 'patch'), (path, method) => {
                const pathItem = openApiSpec.paths[path];
                const operation = pathItem[method];
                // Skip if operation doesn't exist for this method
                if (!operation)
                    return true;
                // If operation has requestBody, it must have a schema
                if (operation.requestBody) {
                    const requestBody = operation.requestBody;
                    const content = requestBody.content;
                    // Every content type must have a schema
                    for (const contentType of Object.keys(content)) {
                        const mediaType = content[contentType];
                        expect(mediaType.schema).toBeDefined();
                        // If schema is a reference, it must exist in components
                        if (mediaType.schema && '$ref' in mediaType.schema) {
                            const ref = mediaType.schema.$ref;
                            const schemaName = ref.split('/').pop();
                            expect(openApiSpec.components?.schemas?.[schemaName]).toBeDefined();
                        }
                    }
                }
                return true;
            }), { numRuns: 100 });
        });
        it('should validate that all response schemas are properly defined and complete', () => {
            fc.assert(fc.property(fc.constantFrom(...Object.keys(openApiSpec.paths)), fc.constantFrom('post', 'get', 'put', 'delete', 'patch'), (path, method) => {
                const pathItem = openApiSpec.paths[path];
                const operation = pathItem[method];
                // Skip if operation doesn't exist for this method
                if (!operation)
                    return true;
                // Every response must have a schema if it has content
                for (const statusCode of Object.keys(operation.responses)) {
                    const response = operation.responses[statusCode];
                    if (response.content) {
                        for (const contentType of Object.keys(response.content)) {
                            const mediaType = response.content[contentType];
                            expect(mediaType.schema).toBeDefined();
                            // If schema is a reference, it must exist in components
                            if (mediaType.schema && '$ref' in mediaType.schema) {
                                const ref = mediaType.schema.$ref;
                                const schemaName = ref.split('/').pop();
                                expect(openApiSpec.components?.schemas?.[schemaName]).toBeDefined();
                            }
                        }
                    }
                }
                return true;
            }), { numRuns: 100 });
        });
        it('should validate that all schema references are resolvable', () => {
            fc.assert(fc.property(fc.constantFrom(...Object.keys(openApiSpec.components?.schemas || {})), (schemaName) => {
                const schema = openApiSpec.components.schemas[schemaName];
                // Check all properties for references
                if (schema.properties) {
                    for (const propName of Object.keys(schema.properties)) {
                        const property = schema.properties[propName];
                        // If property is a reference, it must be resolvable
                        if ('$ref' in property) {
                            const ref = property.$ref;
                            const referencedSchemaName = ref.split('/').pop();
                            expect(openApiSpec.components?.schemas?.[referencedSchemaName]).toBeDefined();
                        }
                        // If property is an array with items reference
                        if (property.type === 'array' && property.items && '$ref' in property.items) {
                            const ref = property.items.$ref;
                            const referencedSchemaName = ref.split('/').pop();
                            expect(openApiSpec.components?.schemas?.[referencedSchemaName]).toBeDefined();
                        }
                    }
                }
                return true;
            }), { numRuns: 100 });
        });
        it('should validate that required fields are properly specified in all schemas', () => {
            fc.assert(fc.property(fc.constantFrom(...Object.keys(openApiSpec.components?.schemas || {})), (schemaName) => {
                const schema = openApiSpec.components.schemas[schemaName];
                // If schema has required fields, they must exist in properties
                if (schema.required && schema.properties) {
                    for (const requiredField of schema.required) {
                        expect(schema.properties[requiredField]).toBeDefined();
                    }
                }
                return true;
            }), { numRuns: 100 });
        });
        it('should validate that security schemes are properly defined for protected endpoints', () => {
            fc.assert(fc.property(fc.constantFrom(...Object.keys(openApiSpec.paths)), fc.constantFrom('post', 'get', 'put', 'delete', 'patch'), (path, method) => {
                const pathItem = openApiSpec.paths[path];
                const operation = pathItem[method];
                // Skip if operation doesn't exist for this method
                if (!operation)
                    return true;
                // If operation has security requirements, they must reference valid security schemes
                if (operation.security) {
                    for (const securityRequirement of operation.security) {
                        for (const schemeName of Object.keys(securityRequirement)) {
                            expect(openApiSpec.components?.securitySchemes?.[schemeName]).toBeDefined();
                        }
                    }
                }
                return true;
            }), { numRuns: 100 });
        });
        it('should validate that JWT bearer authentication is properly configured', () => {
            // Verify bearerAuth security scheme exists and is properly configured
            expect(openApiSpec.components?.securitySchemes?.bearerAuth).toBeDefined();
            const bearerAuth = openApiSpec.components.securitySchemes.bearerAuth;
            expect(bearerAuth.type).toBe('http');
            expect(bearerAuth.scheme).toBe('bearer');
            expect(bearerAuth.bearerFormat).toBe('JWT');
        });
        it('should validate that error responses follow consistent schema', () => {
            fc.assert(fc.property(fc.constantFrom(...Object.keys(openApiSpec.paths)), fc.constantFrom('post', 'get', 'put', 'delete', 'patch'), fc.constantFrom('400', '401', '403', '500'), (path, method, errorStatus) => {
                const pathItem = openApiSpec.paths[path];
                const operation = pathItem[method];
                // Skip if operation doesn't exist for this method
                if (!operation)
                    return true;
                const response = operation.responses[errorStatus];
                // If error response exists, it should use ErrorResponse schema
                if (response && response.content && response.content['application/json']) {
                    const schema = response.content['application/json'].schema;
                    if (schema && '$ref' in schema) {
                        expect(schema.$ref).toBe('#/components/schemas/ErrorResponse');
                    }
                }
                return true;
            }), { numRuns: 100 });
        });
    });
});
//# sourceMappingURL=openapi-validation.test.js.map
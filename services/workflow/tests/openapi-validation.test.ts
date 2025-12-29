/**
 * Property-based tests for OpenAPI specification validation
 * **Feature: sdd-auth-management, Property 10: Request/response schema validation**
 */

import * as fc from 'fast-check';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import { OpenAPIV3 } from 'openapi-types';

describe('OpenAPI Specification Validation', () => {
  let openApiSpec: OpenAPIV3.Document;

  beforeAll(() => {
    // Load the OpenAPI specification
    const specContent = fs.readFileSync('auth-spec.yaml', 'utf8');
    openApiSpec = yaml.load(specContent) as OpenAPIV3.Document;
  });

  /**
   * **Feature: sdd-auth-management, Property 10: Request/response schema validation**
   * **Validates: Requirements 6.2**
   * 
   * Property: For any API request or response, the system should enforce strict compliance with OpenAPI schema definitions
   */
  describe('Property 10: Request/response schema validation', () => {
    
    it('should validate that all request schemas are properly defined and complete', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.paths)),
          fc.constantFrom('post', 'get', 'put', 'delete', 'patch'),
          (path, method) => {
            const pathItem = openApiSpec.paths[path] as OpenAPIV3.PathItemObject;
            const operation = pathItem[method as keyof OpenAPIV3.PathItemObject] as OpenAPIV3.OperationObject;
            
            // Skip if operation doesn't exist for this method
            if (!operation) return true;
            
            // If operation has requestBody, it must have a schema
            if (operation.requestBody) {
              const requestBody = operation.requestBody as OpenAPIV3.RequestBodyObject;
              const content = requestBody.content;
              
              // Every content type must have a schema
              for (const contentType of Object.keys(content)) {
                const mediaType = content[contentType];
                expect(mediaType.schema).toBeDefined();
                
                // If schema is a reference, it must exist in components
                if (mediaType.schema && '$ref' in mediaType.schema) {
                  const ref = mediaType.schema.$ref as string;
                  const schemaName = ref.split('/').pop();
                  expect(openApiSpec.components?.schemas?.[schemaName!]).toBeDefined();
                }
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that all response schemas are properly defined and complete', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.paths)),
          fc.constantFrom('post', 'get', 'put', 'delete', 'patch'),
          (path, method) => {
            const pathItem = openApiSpec.paths[path] as OpenAPIV3.PathItemObject;
            const operation = pathItem[method as keyof OpenAPIV3.PathItemObject] as OpenAPIV3.OperationObject;
            
            // Skip if operation doesn't exist for this method
            if (!operation) return true;
            
            // Every response must have a schema if it has content
            for (const statusCode of Object.keys(operation.responses)) {
              const response = operation.responses[statusCode] as OpenAPIV3.ResponseObject;
              
              if (response.content) {
                for (const contentType of Object.keys(response.content)) {
                  const mediaType = response.content[contentType];
                  expect(mediaType.schema).toBeDefined();
                  
                  // If schema is a reference, it must exist in components
                  if (mediaType.schema && '$ref' in mediaType.schema) {
                    const ref = mediaType.schema.$ref as string;
                    const schemaName = ref.split('/').pop();
                    expect(openApiSpec.components?.schemas?.[schemaName!]).toBeDefined();
                  }
                }
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that all schema references are resolvable', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.components?.schemas || {})),
          (schemaName) => {
            const schema = openApiSpec.components!.schemas![schemaName] as OpenAPIV3.SchemaObject;
            
            // Check all properties for references
            if (schema.properties) {
              for (const propName of Object.keys(schema.properties)) {
                const property = schema.properties[propName] as OpenAPIV3.SchemaObject;
                
                // If property is a reference, it must be resolvable
                if ('$ref' in property) {
                  const ref = property.$ref as string;
                  const referencedSchemaName = ref.split('/').pop();
                  expect(openApiSpec.components?.schemas?.[referencedSchemaName!]).toBeDefined();
                }
                
                // If property is an array with items reference
                if (property.type === 'array' && property.items && '$ref' in property.items) {
                  const ref = (property.items as any).$ref as string;
                  const referencedSchemaName = ref.split('/').pop();
                  expect(openApiSpec.components?.schemas?.[referencedSchemaName!]).toBeDefined();
                }
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that required fields are properly specified in all schemas', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.components?.schemas || {})),
          (schemaName) => {
            const schema = openApiSpec.components!.schemas![schemaName] as OpenAPIV3.SchemaObject;
            
            // If schema has required fields, they must exist in properties
            if (schema.required && schema.properties) {
              for (const requiredField of schema.required) {
                expect(schema.properties[requiredField]).toBeDefined();
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that security schemes are properly defined for protected endpoints', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.paths)),
          fc.constantFrom('post', 'get', 'put', 'delete', 'patch'),
          (path, method) => {
            const pathItem = openApiSpec.paths[path] as OpenAPIV3.PathItemObject;
            const operation = pathItem[method as keyof OpenAPIV3.PathItemObject] as OpenAPIV3.OperationObject;
            
            // Skip if operation doesn't exist for this method
            if (!operation) return true;
            
            // If operation has security requirements, they must reference valid security schemes
            if (operation.security) {
              for (const securityRequirement of operation.security) {
                for (const schemeName of Object.keys(securityRequirement)) {
                  expect(openApiSpec.components?.securitySchemes?.[schemeName]).toBeDefined();
                }
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that JWT bearer authentication is properly configured', () => {
      // Verify bearerAuth security scheme exists and is properly configured
      expect(openApiSpec.components?.securitySchemes?.bearerAuth).toBeDefined();
      
      const bearerAuth = openApiSpec.components!.securitySchemes!.bearerAuth as OpenAPIV3.HttpSecurityScheme;
      expect(bearerAuth.type).toBe('http');
      expect(bearerAuth.scheme).toBe('bearer');
      expect(bearerAuth.bearerFormat).toBe('JWT');
    });

    it('should validate that error responses follow consistent schema', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.paths)),
          fc.constantFrom('post', 'get', 'put', 'delete', 'patch'),
          fc.constantFrom('400', '401', '403', '500'),
          (path, method, errorStatus) => {
            const pathItem = openApiSpec.paths[path] as OpenAPIV3.PathItemObject;
            const operation = pathItem[method as keyof OpenAPIV3.PathItemObject] as OpenAPIV3.OperationObject;
            
            // Skip if operation doesn't exist for this method
            if (!operation) return true;
            
            const response = operation.responses[errorStatus] as OpenAPIV3.ResponseObject;
            
            // If error response exists, it should use ErrorResponse schema
            if (response && response.content && response.content['application/json']) {
              const schema = response.content['application/json'].schema;
              if (schema && '$ref' in schema) {
                expect((schema as any).$ref).toBe('#/components/schemas/ErrorResponse');
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
  });
});
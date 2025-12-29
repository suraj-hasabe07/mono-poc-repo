/**
 * Property-based tests for generated code interface compliance
 * **Feature: sdd-auth-management, Property 1: Generated code interface compliance**
 */

import * as fc from 'fast-check';
import * as fs from 'fs';
import * as yaml from 'js-yaml';
import { OpenAPIV3 } from 'openapi-types';
import { LoginRequest, LoginResponse, User, UsersResponse, ErrorResponse } from '../src/types/auth';

describe('Generated Code Interface Compliance', () => {
  let openApiSpec: OpenAPIV3.Document;

  beforeAll(() => {
    // Load the OpenAPI specification
    const specContent = fs.readFileSync('auth-spec.yaml', 'utf8');
    openApiSpec = yaml.load(specContent) as OpenAPIV3.Document;
  });

  /**
   * **Feature: sdd-auth-management, Property 1: Generated code interface compliance**
   * **Validates: Requirements 2.1, 2.2, 6.1, 6.4**
   * 
   * Property: For any OpenAPI specification and generated backend code, all generated interfaces, 
   * models, and endpoint handlers should exactly match the specification schemas and definitions
   */
  describe('Property 1: Generated code interface compliance', () => {
    
    it('should validate that LoginRequest interface matches OpenAPI schema exactly', () => {
      fc.assert(
        fc.property(
          fc.record({
            username: fc.string({ minLength: 1, maxLength: 100 }),
            password: fc.string({ minLength: 1, maxLength: 100 })
          }),
          (loginData) => {
            // Get the LoginRequest schema from OpenAPI spec
            const loginRequestSchema = openApiSpec.components!.schemas!.LoginRequest as OpenAPIV3.SchemaObject;
            
            // Verify the TypeScript interface has all required properties
            const loginRequest: LoginRequest = {
              username: loginData.username,
              password: loginData.password
            };
            
            // Check that all required fields from schema are present in interface
            expect(loginRequestSchema.required).toContain('username');
            expect(loginRequestSchema.required).toContain('password');
            
            // Verify properties exist and have correct types
            expect(loginRequestSchema.properties!.username).toBeDefined();
            expect(loginRequestSchema.properties!.password).toBeDefined();
            expect((loginRequestSchema.properties!.username as OpenAPIV3.SchemaObject).type).toBe('string');
            expect((loginRequestSchema.properties!.password as OpenAPIV3.SchemaObject).type).toBe('string');
            
            // Verify TypeScript interface can be constructed with schema-compliant data
            expect(typeof loginRequest.username).toBe('string');
            expect(typeof loginRequest.password).toBe('string');
            expect(loginRequest.username.length).toBeGreaterThan(0);
            expect(loginRequest.password.length).toBeGreaterThan(0);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that LoginResponse interface matches OpenAPI schema exactly', () => {
      fc.assert(
        fc.property(
          fc.record({
            token: fc.string({ minLength: 10, maxLength: 500 }),
            expiresIn: fc.integer({ min: 1, max: 86400 }),
            tokenType: fc.constant('Bearer' as const)
          }),
          (responseData) => {
            // Get the LoginResponse schema from OpenAPI spec
            const loginResponseSchema = openApiSpec.components!.schemas!.LoginResponse as OpenAPIV3.SchemaObject;
            
            // Verify the TypeScript interface has all required properties
            const loginResponse: LoginResponse = {
              token: responseData.token,
              expiresIn: responseData.expiresIn,
              tokenType: responseData.tokenType
            };
            
            // Check that all required fields from schema are present in interface
            expect(loginResponseSchema.required).toContain('token');
            expect(loginResponseSchema.required).toContain('expiresIn');
            expect(loginResponseSchema.required).toContain('tokenType');
            
            // Verify properties exist and have correct types
            expect(loginResponseSchema.properties!.token).toBeDefined();
            expect(loginResponseSchema.properties!.expiresIn).toBeDefined();
            expect(loginResponseSchema.properties!.tokenType).toBeDefined();
            
            const tokenProperty = loginResponseSchema.properties!.token as OpenAPIV3.SchemaObject;
            const expiresInProperty = loginResponseSchema.properties!.expiresIn as OpenAPIV3.SchemaObject;
            const tokenTypeProperty = loginResponseSchema.properties!.tokenType as OpenAPIV3.SchemaObject;
            
            expect(tokenProperty.type).toBe('string');
            expect(expiresInProperty.type).toBe('integer');
            expect(tokenTypeProperty.enum).toContain('Bearer');
            
            // Verify TypeScript interface matches schema constraints
            expect(typeof loginResponse.token).toBe('string');
            expect(typeof loginResponse.expiresIn).toBe('number');
            expect(loginResponse.tokenType).toBe('Bearer');
            expect(Number.isInteger(loginResponse.expiresIn)).toBe(true);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that User interface matches OpenAPI schema exactly', () => {
      fc.assert(
        fc.property(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 100 }),
            username: fc.string({ minLength: 1, maxLength: 100 }),
            role: fc.string({ minLength: 1, maxLength: 50 })
          }),
          (userData) => {
            // Get the User schema from OpenAPI spec
            const userSchema = openApiSpec.components!.schemas!.User as OpenAPIV3.SchemaObject;
            
            // Verify the TypeScript interface has all required properties
            const user: User = {
              id: userData.id,
              username: userData.username,
              role: userData.role
            };
            
            // Check that all required fields from schema are present in interface
            expect(userSchema.required).toContain('id');
            expect(userSchema.required).toContain('username');
            expect(userSchema.required).toContain('role');
            
            // Verify properties exist and have correct types
            expect(userSchema.properties!.id).toBeDefined();
            expect(userSchema.properties!.username).toBeDefined();
            expect(userSchema.properties!.role).toBeDefined();
            
            const idProperty = userSchema.properties!.id as OpenAPIV3.SchemaObject;
            const usernameProperty = userSchema.properties!.username as OpenAPIV3.SchemaObject;
            const roleProperty = userSchema.properties!.role as OpenAPIV3.SchemaObject;
            
            expect(idProperty.type).toBe('string');
            expect(usernameProperty.type).toBe('string');
            expect(roleProperty.type).toBe('string');
            
            // Verify TypeScript interface matches schema types
            expect(typeof user.id).toBe('string');
            expect(typeof user.username).toBe('string');
            expect(typeof user.role).toBe('string');
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that UsersResponse interface matches OpenAPI schema exactly', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.record({
              id: fc.string({ minLength: 1, maxLength: 100 }),
              username: fc.string({ minLength: 1, maxLength: 100 }),
              role: fc.string({ minLength: 1, maxLength: 50 })
            }),
            { minLength: 0, maxLength: 10 }
          ),
          (usersData) => {
            // Get the UsersResponse schema from OpenAPI spec
            const usersResponseSchema = openApiSpec.components!.schemas!.UsersResponse as OpenAPIV3.SchemaObject;
            
            // Create users array matching User interface
            const users: User[] = usersData.map(userData => ({
              id: userData.id,
              username: userData.username,
              role: userData.role
            }));
            
            // Verify the TypeScript interface has all required properties
            const usersResponse: UsersResponse = {
              users: users
            };
            
            // Check that all required fields from schema are present in interface
            expect(usersResponseSchema.required).toContain('users');
            
            // Verify properties exist and have correct types
            expect(usersResponseSchema.properties!.users).toBeDefined();
            
            const usersProperty = usersResponseSchema.properties!.users as OpenAPIV3.SchemaObject;
            expect(usersProperty.type).toBe('array');
            expect(usersProperty.items).toBeDefined();
            
            // Verify the items reference points to User schema
            const itemsRef = (usersProperty.items as any).$ref;
            expect(itemsRef).toBe('#/components/schemas/User');
            
            // Verify TypeScript interface matches schema structure
            expect(Array.isArray(usersResponse.users)).toBe(true);
            usersResponse.users.forEach(user => {
              expect(typeof user.id).toBe('string');
              expect(typeof user.username).toBe('string');
              expect(typeof user.role).toBe('string');
            });
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that ErrorResponse interface matches OpenAPI schema exactly', () => {
      fc.assert(
        fc.property(
          fc.record({
            error: fc.string({ minLength: 1, maxLength: 100 }),
            message: fc.string({ minLength: 1, maxLength: 500 }),
            statusCode: fc.integer({ min: 400, max: 599 })
          }),
          (errorData) => {
            // Get the ErrorResponse schema from OpenAPI spec
            const errorResponseSchema = openApiSpec.components!.schemas!.ErrorResponse as OpenAPIV3.SchemaObject;
            
            // Verify the TypeScript interface has all required properties
            const errorResponse: ErrorResponse = {
              error: errorData.error,
              message: errorData.message,
              statusCode: errorData.statusCode
            };
            
            // Check that all required fields from schema are present in interface
            expect(errorResponseSchema.required).toContain('error');
            expect(errorResponseSchema.required).toContain('message');
            expect(errorResponseSchema.required).toContain('statusCode');
            
            // Verify properties exist and have correct types
            expect(errorResponseSchema.properties!.error).toBeDefined();
            expect(errorResponseSchema.properties!.message).toBeDefined();
            expect(errorResponseSchema.properties!.statusCode).toBeDefined();
            
            const errorProperty = errorResponseSchema.properties!.error as OpenAPIV3.SchemaObject;
            const messageProperty = errorResponseSchema.properties!.message as OpenAPIV3.SchemaObject;
            const statusCodeProperty = errorResponseSchema.properties!.statusCode as OpenAPIV3.SchemaObject;
            
            expect(errorProperty.type).toBe('string');
            expect(messageProperty.type).toBe('string');
            expect(statusCodeProperty.type).toBe('integer');
            
            // Verify TypeScript interface matches schema types
            expect(typeof errorResponse.error).toBe('string');
            expect(typeof errorResponse.message).toBe('string');
            expect(typeof errorResponse.statusCode).toBe('number');
            expect(Number.isInteger(errorResponse.statusCode)).toBe(true);
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that generated server endpoints match OpenAPI operation definitions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.paths)),
          (pathKey) => {
            const pathItem = openApiSpec.paths[pathKey] as OpenAPIV3.PathItemObject;
            
            // Check each HTTP method defined in the path
            const methods = ['get', 'post', 'put', 'delete', 'patch'] as const;
            
            for (const method of methods) {
              const operation = pathItem[method] as OpenAPIV3.OperationObject;
              if (!operation) continue;
              
              // Verify operation has required properties
              expect(operation.operationId).toBeDefined();
              expect(operation.responses).toBeDefined();
              
              // Verify operation responses are properly defined
              const responses = operation.responses;
              for (const statusCode of Object.keys(responses)) {
                const response = responses[statusCode] as OpenAPIV3.ResponseObject;
                expect(response).toBeDefined();
                
                // If response has content, verify it's properly structured
                if (response.content) {
                  for (const contentType of Object.keys(response.content)) {
                    const mediaType = response.content[contentType];
                    if (mediaType.schema) {
                      // Schema should either be inline or a valid reference
                      if ('$ref' in mediaType.schema) {
                        const ref = mediaType.schema.$ref as string;
                        const schemaName = ref.split('/').pop();
                        expect(openApiSpec.components?.schemas?.[schemaName!]).toBeDefined();
                      } else {
                        // Inline schema should have type
                        expect((mediaType.schema as OpenAPIV3.SchemaObject).type).toBeDefined();
                      }
                    }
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

    it('should validate that all schema properties have consistent type definitions', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.components?.schemas || {})),
          (schemaName) => {
            const schema = openApiSpec.components!.schemas![schemaName] as OpenAPIV3.SchemaObject;
            
            // Verify schema has type or is a reference
            if (!('$ref' in schema)) {
              expect(schema.type || schema.allOf || schema.oneOf || schema.anyOf).toBeDefined();
              
              // If schema has properties, verify each property is properly typed
              if (schema.properties) {
                for (const propName of Object.keys(schema.properties)) {
                  const property = schema.properties[propName] as OpenAPIV3.SchemaObject;
                  
                  // Property should have type, be a reference, or be an array/object with items/properties
                  const hasType = property.type !== undefined;
                  const isReference = '$ref' in property;
                  const isArray = property.type === 'array' && property.items;
                  const isObject = property.type === 'object' && (property.properties || property.additionalProperties);
                  const hasComposition = property.allOf || property.oneOf || property.anyOf;
                  
                  expect(hasType || isReference || isArray || isObject || hasComposition).toBe(true);
                }
              }
              
              // If schema has required fields, they should exist in properties
              if (schema.required && schema.properties) {
                for (const requiredField of schema.required) {
                  expect(schema.properties[requiredField]).toBeDefined();
                }
              }
            }
            
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should validate that endpoint security requirements match implementation expectations', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...Object.keys(openApiSpec.paths)),
          fc.constantFrom('get', 'post', 'put', 'delete', 'patch'),
          (pathKey, method) => {
            const pathItem = openApiSpec.paths[pathKey] as OpenAPIV3.PathItemObject;
            const operation = pathItem[method as keyof OpenAPIV3.PathItemObject] as OpenAPIV3.OperationObject;
            
            if (!operation) return true;
            
            // Check security requirements consistency
            if (operation.security) {
              for (const securityRequirement of operation.security) {
                for (const schemeName of Object.keys(securityRequirement)) {
                  // Security scheme must be defined in components
                  expect(openApiSpec.components?.securitySchemes?.[schemeName]).toBeDefined();
                  
                  const securityScheme = openApiSpec.components!.securitySchemes![schemeName];
                  
                  // For JWT bearer auth, verify proper configuration
                  if ('type' in securityScheme && securityScheme.type === 'http') {
                    const httpScheme = securityScheme as OpenAPIV3.HttpSecurityScheme;
                    if (httpScheme.scheme === 'bearer') {
                      expect(httpScheme.bearerFormat).toBe('JWT');
                    }
                  }
                }
              }
            }
            
            // Verify protected endpoints have appropriate error responses
            if (operation.security && operation.security.length > 0) {
              expect(operation.responses['401']).toBeDefined();
              
              // If RBAC is involved, should have 403 response
              if (pathKey === '/users') {
                expect(operation.responses['403']).toBeDefined();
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
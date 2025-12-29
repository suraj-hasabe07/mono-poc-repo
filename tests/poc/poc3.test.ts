// PoC-3 Validation: Instance Service - Dynamic Validation System
import { describe, it, expect, beforeAll } from 'vitest';
import { B2B2CSDK } from '@b2b2c/sdk';
import { Schema, BusinessObject } from '@b2b2c/types';

describe('PoC-3: Instance Service Validation', () => {
  let sdk: B2B2CSDK;
  let testSchema: Schema;
  let testObject: BusinessObject;

  beforeAll(async () => {
    sdk = new B2B2CSDK({
      baseURL: 'http://localhost:3003',
      timeout: 10000
    });

    // Create a test schema
    testSchema = await sdk.createSchema({
      name: 'TestSchema',
      version: '1.0.0',
      definition: {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 3 },
          age: { type: 'number', minimum: 0, maximum: 150 },
          email: { type: 'string', format: 'email' }
        },
        required: ['name', 'email']
      }
    });
  });

  describe('Schema Management', () => {
    it('should create a schema', () => {
      expect(testSchema).toBeDefined();
      expect(testSchema.id).toBeDefined();
      expect(testSchema.name).toBe('TestSchema');
      expect(testSchema.version).toBe('1.0.0');
    });

    it('should retrieve schema by ID', async () => {
      const schema = await sdk.getSchema(testSchema.id);
      
      expect(schema).toBeDefined();
      expect(schema.id).toBe(testSchema.id);
      expect(schema.name).toBe(testSchema.name);
    });

    it('should list all schemas', async () => {
      const schemasResponse = await sdk.getSchemas(1, 10);
      
      expect(schemasResponse).toBeDefined();
      expect(schemasResponse.data).toBeInstanceOf(Array);
      expect(schemasResponse.data.length).toBeGreaterThan(0);
    });
  });

  describe('Data Validation', () => {
    it('should validate data against schema - valid data', async () => {
      const validData = {
        name: 'John Doe',
        age: 30,
        email: 'john@example.com'
      };

      const validationResult = await sdk.validateData(testSchema.id, validData);
      
      expect(validationResult.success).toBe(true);
      expect(validationResult.data).toBe(true);
    });

    it('should reject invalid data - missing required field', async () => {
      const invalidData = {
        age: 30
      };

      const validationResult = await sdk.validateData(testSchema.id, invalidData);
      
      expect(validationResult.success).toBe(false);
    });

    it('should reject invalid data - type mismatch', async () => {
      const invalidData = {
        name: 'John Doe',
        age: 'thirty',
        email: 'john@example.com'
      };

      const validationResult = await sdk.validateData(testSchema.id, invalidData);
      
      expect(validationResult.success).toBe(false);
    });

    it('should reject invalid data - constraint violation', async () => {
      const invalidData = {
        name: 'Jo',
        age: 200,
        email: 'john@example.com'
      };

      const validationResult = await sdk.validateData(testSchema.id, invalidData);
      
      expect(validationResult.success).toBe(false);
    });

    it('should reject invalid email format', async () => {
      const invalidData = {
        name: 'John Doe',
        age: 30,
        email: 'invalid-email'
      };

      const validationResult = await sdk.validateData(testSchema.id, invalidData);
      
      expect(validationResult.success).toBe(false);
    });
  });

  describe('Business Object Management', () => {
    it('should create a business object with valid data', async () => {
      const objectData = {
        type: 'TestObject',
        schemaId: testSchema.id,
        data: {
          name: 'John Doe',
          age: 30,
          email: 'john@example.com'
        }
      };

      testObject = await sdk.createBusinessObject(objectData);
      
      expect(testObject).toBeDefined();
      expect(testObject.id).toBeDefined();
      expect(testObject.schemaId).toBe(testSchema.id);
      expect(testObject.data.name).toBe('John Doe');
    });

    it('should retrieve business object by ID', async () => {
      const object = await sdk.getBusinessObject(testObject.id);
      
      expect(object).toBeDefined();
      expect(object.id).toBe(testObject.id);
      expect(object.data).toEqual(testObject.data);
    });

    it('should update business object', async () => {
      const updateData = {
        data: {
          name: 'Jane Doe',
          age: 25,
          email: 'jane@example.com'
        }
      };

      const updatedObject = await sdk.updateBusinessObject(testObject.id, updateData);
      
      expect(updatedObject.data.name).toBe('Jane Doe');
      expect(updatedObject.data.age).toBe(25);
    });

    it('should validate business object', async () => {
      const validationResult = await sdk.validateBusinessObject(testObject.id);
      
      expect(validationResult.success).toBe(true);
    });

    it('should delete business object', async () => {
      await sdk.deleteBusinessObject(testObject.id);
      
      await expect(
        sdk.getBusinessObject(testObject.id)
      ).rejects.toThrow();
    });
  });

  describe('Schema Versioning', () => {
    it('should support multiple schema versions', async () => {
      const v2Schema = await sdk.createSchema({
        name: 'TestSchema',
        version: '2.0.0',
        definition: {
          type: 'object',
          properties: {
            name: { type: 'string', minLength: 3 },
            age: { type: 'number', minimum: 0, maximum: 150 },
            email: { type: 'string', format: 'email' },
            phone: { type: 'string' }
          },
          required: ['name', 'email', 'phone']
        }
      });

      expect(v2Schema).toBeDefined();
      expect(v2Schema.version).toBe('2.0.0');
      expect(v2Schema.id).not.toBe(testSchema.id);
    });
  });
});
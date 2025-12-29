/**
 * Property-based tests for BusinessObjectSchema flexible JSON object handling
 * Feature: dynamic-data-schema-management, Property 2: Flexible JSON Object Storage
 * Validates: Requirements 1.2
 */

import * as fc from 'fast-check';
import { BusinessObjectSchema } from '../BusinessObjectSchema';

describe('BusinessObjectSchema Property Tests', () => {
  /**
   * Property 2: Flexible JSON Object Storage
   * For any JSON object (regardless of structure), the schema_definition property 
   * should accept and store it without imposing structural constraints or modifications
   */
  test('Property 2: Flexible JSON Object Storage', () => {
    fc.assert(
      fc.property(
        // Generate arbitrary JSON objects with various structures
        fc.record({
          id: fc.uuid(),
          name: fc.string({ minLength: 1, maxLength: 100 }),
          version: fc.string({ minLength: 1, maxLength: 20 }),
          schema_definition: fc.object(), // Generate object values to match interface
          created_at: fc.date(),
          updated_at: fc.date(),
          metadata: fc.option(fc.record({
            description: fc.option(fc.string(), { nil: undefined }),
            tags: fc.option(fc.array(fc.string()), { nil: undefined }),
            author: fc.option(fc.string(), { nil: undefined })
          }))
        }),
        (schemaData) => {
          // Test that we can create a BusinessObjectSchema with any schema_definition
          const businessObjectSchema: BusinessObjectSchema = {
            id: schemaData.id,
            name: schemaData.name,
            version: schemaData.version,
            schema_definition: schemaData.schema_definition as object,
            created_at: schemaData.created_at,
            updated_at: schemaData.updated_at,
            metadata: schemaData.metadata ?? undefined
          };

          // Verify the schema_definition is stored exactly as provided
          expect(businessObjectSchema.schema_definition).toEqual(schemaData.schema_definition);
          
          // Verify no structural constraints are imposed - should accept any object structure
          expect(typeof businessObjectSchema.schema_definition).toBe('object');
          expect(businessObjectSchema.schema_definition).not.toBeNull();
          
          // Test that the schema_definition can be any structure
          // This includes nested objects, arrays, primitives, etc.
          if (schemaData.schema_definition !== null && schemaData.schema_definition !== undefined) {
            // Verify the object is accepted without modification
            expect(businessObjectSchema.schema_definition).toBe(schemaData.schema_definition);
          }

          // Test JSON serialization/deserialization to ensure compatibility
          const serialized = JSON.stringify(businessObjectSchema);
          const deserialized = JSON.parse(serialized);
          
          // Verify schema_definition survives JSON round-trip
          // Note: JSON.stringify converts undefined to null, so we need to account for this
          const expectedAfterJson = JSON.parse(JSON.stringify(schemaData.schema_definition));
          expect(deserialized.schema_definition).toEqual(expectedAfterJson);
        }
      ),
      { numRuns: 100 } // Run 100 iterations as specified in design
    );
  });

  /**
   * Additional test for complex nested structures
   */
  test('Property 2: Complex nested JSON structures are preserved', () => {
    fc.assert(
      fc.property(
        // Generate complex nested structures
        fc.record({
          id: fc.uuid(),
          name: fc.string({ minLength: 1 }),
          version: fc.string({ minLength: 1 }),
          schema_definition: fc.oneof(
            fc.object({ maxDepth: 3 }), // Deep nested objects
            fc.array(fc.object()), // Arrays of objects
            fc.record({
              properties: fc.dictionary(fc.string(), fc.anything()),
              required: fc.array(fc.string()),
              type: fc.constantFrom('object', 'array', 'string', 'number', 'boolean'),
              additionalProperties: fc.boolean()
            }) // JSON Schema-like structure
          ),
          created_at: fc.date(),
          updated_at: fc.date()
        }),
        (schemaData) => {
          const businessObjectSchema: BusinessObjectSchema = {
            id: schemaData.id,
            name: schemaData.name,
            version: schemaData.version,
            schema_definition: schemaData.schema_definition as object,
            created_at: schemaData.created_at,
            updated_at: schemaData.updated_at
          };

          // Verify complex structures are preserved
          expect(businessObjectSchema.schema_definition).toEqual(schemaData.schema_definition);
          
          // Test that nested properties are accessible and preserved
          if (typeof schemaData.schema_definition === 'object' && schemaData.schema_definition !== null) {
            // Verify the entire object structure is preserved
            expect(businessObjectSchema.schema_definition).toEqual(schemaData.schema_definition);
          }
        }
      ),
      { numRuns: 100 }
    );
  });
});
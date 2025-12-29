/**
 * Property-based tests for PropertyPathResolver
 * Tests nested property path resolution and array element validation
 */

import { describe, it, expect } from 'vitest';
import fc from 'fast-check';
import { PropertyPathResolver } from './PropertyPathResolver';

describe('PropertyPathResolver', () => {
  describe('Property 31: Nested property path resolution', () => {
    /**
     * **Feature: instance-validation, Property 31: Nested property path resolution**
     * **Validates: Requirements 9.1, 9.4**
     * 
     * For any instance with nested objects or arrays, validation rules should support 
     * dot notation for property paths, and errors should include the full path including array indices.
     */
    it('should resolve nested property paths correctly', () => {
      fc.assert(
        fc.property(
          // Generate nested objects with various structures
          fc.record({
            user: fc.record({
              name: fc.string(),
              address: fc.record({
                street: fc.string(),
                city: fc.string(),
                zipCode: fc.string(),
              }),
              orders: fc.array(
                fc.record({
                  id: fc.string(),
                  items: fc.array(
                    fc.record({
                      name: fc.string(),
                      price: fc.float({ min: 0, max: 1000 }),
                    })
                  ),
                })
              ),
            }),
            settings: fc.record({
              theme: fc.string(),
              notifications: fc.record({
                email: fc.boolean(),
                sms: fc.boolean(),
              }),
            }),
          }),
          (testObject) => {
            // Test simple nested property access
            const userNameResult = PropertyPathResolver.resolvePath(testObject, 'user.name');
            expect(userNameResult.exists).toBe(true);
            expect(userNameResult.value).toBe(testObject.user.name);
            expect(userNameResult.fullPath).toBe('user.name');

            // Test deeply nested property access
            const cityResult = PropertyPathResolver.resolvePath(testObject, 'user.address.city');
            expect(cityResult.exists).toBe(true);
            expect(cityResult.value).toBe(testObject.user.address.city);
            expect(cityResult.fullPath).toBe('user.address.city');

            // Test array access with index
            if (testObject.user.orders.length > 0) {
              const firstOrderResult = PropertyPathResolver.resolvePath(testObject, 'user.orders[0].id');
              expect(firstOrderResult.exists).toBe(true);
              expect(firstOrderResult.value).toBe(testObject.user.orders[0].id);
              expect(firstOrderResult.fullPath).toBe('user.orders[0].id');

              // Test nested array access
              if (testObject.user.orders[0].items.length > 0) {
                const firstItemResult = PropertyPathResolver.resolvePath(testObject, 'user.orders[0].items[0].name');
                expect(firstItemResult.exists).toBe(true);
                expect(firstItemResult.value).toBe(testObject.user.orders[0].items[0].name);
                expect(firstItemResult.fullPath).toBe('user.orders[0].items[0].name');
              }
            }

            // Test non-existent paths return correct error information
            const nonExistentResult = PropertyPathResolver.resolvePath(testObject, 'user.nonexistent.property');
            expect(nonExistentResult.exists).toBe(false);
            expect(nonExistentResult.value).toBe(undefined);
            expect(nonExistentResult.fullPath).toBe('user.nonexistent');

            // Test array index out of bounds
            const outOfBoundsResult = PropertyPathResolver.resolvePath(testObject, 'user.orders[999].id');
            expect(outOfBoundsResult.exists).toBe(false);
            expect(outOfBoundsResult.value).toBe(undefined);
            expect(outOfBoundsResult.fullPath).toBe('user.orders[999]');
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle edge cases in path resolution', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant(null),
            fc.constant(undefined),
            fc.record({}),
            fc.record({ empty: fc.record({}) }),
            fc.record({ emptyArray: fc.constant([]) })
          ),
          fc.string({ minLength: 1, maxLength: 50 }).filter(s => !s.includes('[') && !s.includes(']')),
          (testObject, propertyName) => {
            const result = PropertyPathResolver.resolvePath(testObject, propertyName);
            
            // For null/undefined objects, should always return not found
            if (testObject === null || testObject === undefined) {
              expect(result.exists).toBe(false);
              expect(result.value).toBe(undefined);
              expect(result.fullPath).toBe(propertyName);
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 32: Array element validation', () => {
    /**
     * **Feature: instance-validation, Property 32: Array element validation**
     * **Validates: Requirements 9.2, 9.3**
     * 
     * For any instance property that is an array, each element should be validated 
     * against applicable rules, and errors should include the array index.
     */
    it('should correctly resolve array elements and include indices in paths', () => {
      fc.assert(
        fc.property(
          fc.record({
            items: fc.array(
              fc.record({
                id: fc.string(),
                name: fc.string(),
                tags: fc.array(fc.string()),
              }),
              { minLength: 1, maxLength: 10 }
            ),
            matrix: fc.array(
              fc.array(fc.integer(), { minLength: 1, maxLength: 5 }),
              { minLength: 1, maxLength: 5 }
            ),
          }),
          (testObject) => {
            // Test array element access
            for (let i = 0; i < testObject.items.length; i++) {
              const itemResult = PropertyPathResolver.resolvePath(testObject, `items[${i}].id`);
              expect(itemResult.exists).toBe(true);
              expect(itemResult.value).toBe(testObject.items[i].id);
              expect(itemResult.fullPath).toBe(`items[${i}].id`);

              // Test nested array access
              for (let j = 0; j < testObject.items[i].tags.length; j++) {
                const tagResult = PropertyPathResolver.resolvePath(testObject, `items[${i}].tags[${j}]`);
                expect(tagResult.exists).toBe(true);
                expect(tagResult.value).toBe(testObject.items[i].tags[j]);
                expect(tagResult.fullPath).toBe(`items[${i}].tags[${j}]`);
              }
            }

            // Test 2D array access
            for (let i = 0; i < testObject.matrix.length; i++) {
              for (let j = 0; j < testObject.matrix[i].length; j++) {
                const matrixResult = PropertyPathResolver.resolvePath(testObject, `matrix[${i}][${j}]`);
                expect(matrixResult.exists).toBe(true);
                expect(matrixResult.value).toBe(testObject.matrix[i][j]);
                expect(matrixResult.fullPath).toBe(`matrix[${i}][${j}]`);
              }
            }

            // Test out of bounds access includes correct index in path
            const outOfBoundsResult = PropertyPathResolver.resolvePath(testObject, `items[${testObject.items.length}].id`);
            expect(outOfBoundsResult.exists).toBe(false);
            expect(outOfBoundsResult.value).toBe(undefined);
            expect(outOfBoundsResult.fullPath).toBe(`items[${testObject.items.length}]`);
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle invalid array access gracefully', () => {
      fc.assert(
        fc.property(
          fc.record({
            notAnArray: fc.string(),
            emptyArray: fc.constant([]),
            nullArray: fc.constant(null),
          }),
          (testObject) => {
            // Test accessing non-array as array
            const nonArrayResult = PropertyPathResolver.resolvePath(testObject, 'notAnArray[0]');
            expect(nonArrayResult.exists).toBe(false);
            expect(nonArrayResult.value).toBe(undefined);
            expect(nonArrayResult.fullPath).toBe('notAnArray[0]');

            // Test accessing empty array
            const emptyArrayResult = PropertyPathResolver.resolvePath(testObject, 'emptyArray[0]');
            expect(emptyArrayResult.exists).toBe(false);
            expect(emptyArrayResult.value).toBe(undefined);
            expect(emptyArrayResult.fullPath).toBe('emptyArray[0]');

            // Test accessing null as array
            const nullArrayResult = PropertyPathResolver.resolvePath(testObject, 'nullArray[0]');
            expect(nullArrayResult.exists).toBe(false);
            expect(nullArrayResult.value).toBe(undefined);
            expect(nullArrayResult.fullPath).toBe('nullArray'); // Path stops at null property
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Property 33: Array constraint validation', () => {
    /**
     * **Feature: instance-validation, Property 33: Array constraint validation**
     * **Validates: Requirements 9.5**
     * 
     * For any array property with min/max length or element type constraints, 
     * the validation should enforce these constraints.
     */
    it('should support path validation for array constraints', () => {
      fc.assert(
        fc.property(
          fc.record({
            shortArray: fc.array(fc.string(), { minLength: 0, maxLength: 2 }),
            longArray: fc.array(fc.integer(), { minLength: 5, maxLength: 20 }),
            mixedArray: fc.array(
              fc.oneof(fc.string(), fc.integer(), fc.boolean()),
              { minLength: 1, maxLength: 10 }
            ),
          }),
          (testObject) => {
            // Test that we can access array length through path resolution
            const shortArrayResult = PropertyPathResolver.resolvePath(testObject, 'shortArray');
            expect(shortArrayResult.exists).toBe(true);
            expect(Array.isArray(shortArrayResult.value)).toBe(true);
            expect((shortArrayResult.value as any[]).length).toBe(testObject.shortArray.length);
            expect((shortArrayResult.value as any[]).length).toBeLessThanOrEqual(2);

            const longArrayResult = PropertyPathResolver.resolvePath(testObject, 'longArray');
            expect(longArrayResult.exists).toBe(true);
            expect(Array.isArray(longArrayResult.value)).toBe(true);
            expect((longArrayResult.value as any[]).length).toBe(testObject.longArray.length);
            expect((longArrayResult.value as any[]).length).toBeGreaterThanOrEqual(5);

            // Test that individual elements can be accessed for type validation
            for (let i = 0; i < testObject.shortArray.length; i++) {
              const elementResult = PropertyPathResolver.resolvePath(testObject, `shortArray[${i}]`);
              expect(elementResult.exists).toBe(true);
              expect(typeof elementResult.value).toBe('string');
            }

            for (let i = 0; i < testObject.longArray.length; i++) {
              const elementResult = PropertyPathResolver.resolvePath(testObject, `longArray[${i}]`);
              expect(elementResult.exists).toBe(true);
              expect(typeof elementResult.value).toBe('number');
            }
          }
        ),
        { numRuns: 100 }
      );
    });
  });

  describe('Path parsing and validation', () => {
    it('should parse valid paths correctly', () => {
      fc.assert(
        fc.property(
          fc.oneof(
            fc.constant('simple'),
            fc.constant('nested.property'),
            fc.constant('array[0]'),
            fc.constant('nested.array[0].property'),
            fc.constant('deep.nested.object.property'),
            fc.constant('matrix[0][1]'),
            fc.constant('complex.nested[0].array[1].deep.property')
          ),
          (path) => {
            const segments = PropertyPathResolver.parsePath(path);
            expect(segments.length).toBeGreaterThan(0);
            
            // Verify that parsing doesn't throw
            expect(() => PropertyPathResolver.parsePath(path)).not.toThrow();
          }
        ),
        { numRuns: 100 }
      );
    });

    it('should handle invalid paths gracefully', () => {
      const invalidPaths = [
        'unclosed[bracket',
        'invalid[abc]',
      ];

      const validButEdgePaths = [
        '', // Empty path
      ];

      const edgePathsThatThrow = [
        'empty[]', // Empty array index (should throw)
      ];

      // Invalid paths should throw during parsing
      for (const path of invalidPaths) {
        expect(() => PropertyPathResolver.parsePath(path)).toThrow();
      }

      // Edge paths that should also throw
      for (const path of edgePathsThatThrow) {
        expect(() => PropertyPathResolver.parsePath(path)).toThrow();
      }

      // Edge case paths should be handled gracefully
      for (const path of validButEdgePaths) {
        if (path === '') {
          // Empty path should return empty segments
          const segments = PropertyPathResolver.parsePath(path);
          expect(segments).toEqual([]);
        } else {
          // Other edge cases should either throw or return some result
          expect(() => {
            const segments = PropertyPathResolver.parsePath(path);
            expect(Array.isArray(segments)).toBe(true);
          }).not.toThrow();
        }
      }
    });
  });

  describe('Utility methods', () => {
    it('should provide correct convenience methods', () => {
      const testObject = {
        user: {
          name: 'John',
          age: 30,
        },
        items: [{ id: '1' }, { id: '2' }],
      };

      // Test getValue convenience method
      expect(PropertyPathResolver.getValue(testObject, 'user.name')).toBe('John');
      expect(PropertyPathResolver.getValue(testObject, 'items[0].id')).toBe('1');
      expect(PropertyPathResolver.getValue(testObject, 'nonexistent')).toBe(undefined);

      // Test pathExists method
      expect(PropertyPathResolver.pathExists(testObject, 'user.name')).toBe(true);
      expect(PropertyPathResolver.pathExists(testObject, 'items[0].id')).toBe(true);
      expect(PropertyPathResolver.pathExists(testObject, 'nonexistent')).toBe(false);
      expect(PropertyPathResolver.pathExists(testObject, 'items[999]')).toBe(false);
    });

    it('should validate multiple paths correctly', () => {
      const validPaths = ['user.name', 'items[0].id', 'nested.deep.property'];
      const invalidPaths = ['unclosed[', 'invalid[abc]'];
      const mixedPaths = [...validPaths, ...invalidPaths];

      const validResult = PropertyPathResolver.validatePaths(validPaths);
      expect(validResult.valid).toBe(true);
      expect(validResult.errors).toEqual([]);

      const invalidResult = PropertyPathResolver.validatePaths(invalidPaths);
      expect(invalidResult.valid).toBe(false);
      expect(invalidResult.errors.length).toBeGreaterThan(0);

      const mixedResult = PropertyPathResolver.validatePaths(mixedPaths);
      expect(mixedResult.valid).toBe(false);
      expect(mixedResult.errors.length).toBeGreaterThan(0);
    });

    it('should extract accessed paths correctly', () => {
      const testCases = [
        { path: 'user.name', expected: ['user', 'user.name'] },
        { path: 'items[0].id', expected: ['items', 'items[0]', 'items[0].id'] },
        { path: 'matrix[0][1]', expected: ['matrix', 'matrix[0]', 'matrix[0][1]'] },
        { path: 'simple', expected: ['simple'] },
      ];

      for (const { path, expected } of testCases) {
        const accessed = PropertyPathResolver.getAccessedPaths(path);
        expect(accessed).toEqual(expected);
      }
    });
  });
});
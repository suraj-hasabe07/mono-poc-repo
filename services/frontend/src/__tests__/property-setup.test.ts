import * as fc from 'fast-check'
import { deepClone, isEmpty } from '@/utils'

describe('Property-Based Testing Setup', () => {
  test('deepClone preserves structure for simple objects', () => {
    fc.assert(fc.property(
      fc.dictionary(fc.string(), fc.oneof(fc.string(), fc.integer(), fc.boolean())),
      (obj) => {
        const cloned = deepClone(obj)
        expect(cloned).toEqual(obj)
        if (typeof obj === 'object' && obj !== null) {
          expect(cloned).not.toBe(obj)
        }
      }
    ), { numRuns: 100 })
  })

  test('isEmpty correctly identifies empty values', () => {
    fc.assert(fc.property(
      fc.oneof(
        fc.constant(null),
        fc.constant(undefined),
        fc.constant(''),
        fc.constant('   '), // whitespace string
        fc.constant([]),
        fc.constant({})
      ),
      (emptyValue) => {
        expect(isEmpty(emptyValue)).toBe(true)
      }
    ), { numRuns: 100 })
  })

  test('isEmpty correctly identifies non-empty values', () => {
    fc.assert(fc.property(
      fc.oneof(
        fc.string({ minLength: 1 }).filter(s => s.trim().length > 0),
        fc.array(fc.anything(), { minLength: 1 }),
        fc.dictionary(fc.string(), fc.anything(), { minKeys: 1 }),
        fc.integer(),
        fc.boolean()
      ),
      (nonEmptyValue) => {
        expect(isEmpty(nonEmptyValue)).toBe(false)
      }
    ), { numRuns: 100 })
  })
})
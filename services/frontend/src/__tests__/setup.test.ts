import { inferFieldType, extractValidationRules, generateLabel, deepClone, isEmpty } from '@/utils'
import { FieldType } from '@/types'
import { JSONSchema7 } from 'json-schema'

describe('Project Setup', () => {
  test('TypeScript types are properly exported', () => {
    expect(FieldType.STRING).toBe('string')
    expect(FieldType.NUMBER).toBe('number')
    expect(FieldType.BOOLEAN).toBe('boolean')
  })

  test('Utility functions are working', () => {
    // Test inferFieldType
    const stringSchema: JSONSchema7 = { type: 'string' }
    expect(inferFieldType(stringSchema)).toBe(FieldType.STRING)

    // Test generateLabel
    expect(generateLabel('firstName')).toBe('First Name')
    expect(generateLabel('user_email')).toBe('User email')

    // Test deepClone
    const obj = { a: 1, b: { c: 2 } }
    const cloned = deepClone(obj)
    expect(cloned).toEqual(obj)
    expect(cloned).not.toBe(obj)
    expect(cloned.b).not.toBe(obj.b)

    // Test isEmpty
    expect(isEmpty('')).toBe(true)
    expect(isEmpty(null)).toBe(true)
    expect(isEmpty(undefined)).toBe(true)
    expect(isEmpty([])).toBe(true)
    expect(isEmpty({})).toBe(true)
    expect(isEmpty('test')).toBe(false)
    expect(isEmpty([1])).toBe(false)
    expect(isEmpty({ a: 1 })).toBe(false)
  })

  test('Validation rules extraction works', () => {
    const schema: JSONSchema7 = {
      type: 'string',
      minLength: 3,
      maxLength: 10,
      pattern: '^[a-zA-Z]+$'
    }
    
    const rules = extractValidationRules(schema, true)
    expect(rules).toHaveLength(4)
    expect(rules.find(r => r.type === 'required')).toBeDefined()
    expect(rules.find(r => r.type === 'minLength')).toEqual({ type: 'minLength', value: 3 })
    expect(rules.find(r => r.type === 'maxLength')).toEqual({ type: 'maxLength', value: 10 })
    expect(rules.find(r => r.type === 'pattern')).toEqual({ type: 'pattern', value: '^[a-zA-Z]+$' })
  })
})
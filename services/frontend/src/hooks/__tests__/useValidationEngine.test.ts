import { renderHook } from '@testing-library/react'
import { useValidationEngine } from '../useValidationEngine'
import { ValidationRule, FieldType } from '../../types'
import { JSONSchema7 } from 'json-schema'

describe('useValidationEngine', () => {
  let validationEngine: ReturnType<typeof useValidationEngine>

  beforeEach(() => {
    const { result } = renderHook(() => useValidationEngine())
    validationEngine = result.current
  })

  describe('validateField', () => {
    it('should validate required fields correctly', () => {
      const rules: ValidationRule[] = [{ type: 'required' }]
      
      // Test empty values
      expect(validationEngine.validateField('', rules).isValid).toBe(false)
      expect(validationEngine.validateField(null, rules).isValid).toBe(false)
      expect(validationEngine.validateField(undefined, rules).isValid).toBe(false)
      expect(validationEngine.validateField([], rules).isValid).toBe(false)
      expect(validationEngine.validateField({}, rules).isValid).toBe(false)
      
      // Test valid values
      expect(validationEngine.validateField('test', rules).isValid).toBe(true)
      expect(validationEngine.validateField(123, rules).isValid).toBe(true)
      expect(validationEngine.validateField(true, rules).isValid).toBe(true)
      expect(validationEngine.validateField(['item'], rules).isValid).toBe(true)
      expect(validationEngine.validateField({ key: 'value' }, rules).isValid).toBe(true)
    })

    it('should validate string length constraints', () => {
      const minLengthRule: ValidationRule[] = [{ type: 'minLength', value: 3 }]
      const maxLengthRule: ValidationRule[] = [{ type: 'maxLength', value: 10 }]
      
      // Test minLength
      expect(validationEngine.validateField('ab', minLengthRule).isValid).toBe(false)
      expect(validationEngine.validateField('abc', minLengthRule).isValid).toBe(true)
      expect(validationEngine.validateField('abcd', minLengthRule).isValid).toBe(true)
      
      // Test maxLength
      expect(validationEngine.validateField('short', maxLengthRule).isValid).toBe(true)
      expect(validationEngine.validateField('exactly10c', maxLengthRule).isValid).toBe(true)
      expect(validationEngine.validateField('this is too long', maxLengthRule).isValid).toBe(false)
    })

    it('should validate pattern constraints', () => {
      const emailPattern: ValidationRule[] = [{ 
        type: 'pattern', 
        value: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$' 
      }]
      
      expect(validationEngine.validateField('test@example.com', emailPattern).isValid).toBe(true)
      expect(validationEngine.validateField('invalid-email', emailPattern).isValid).toBe(false)
      expect(validationEngine.validateField('test@', emailPattern).isValid).toBe(false)
    })

    it('should validate number constraints', () => {
      const minRule: ValidationRule[] = [{ type: 'minimum', value: 10 }]
      const maxRule: ValidationRule[] = [{ type: 'maximum', value: 100 }]
      
      // Test minimum
      expect(validationEngine.validateField(5, minRule).isValid).toBe(false)
      expect(validationEngine.validateField(10, minRule).isValid).toBe(true)
      expect(validationEngine.validateField(15, minRule).isValid).toBe(true)
      
      // Test maximum
      expect(validationEngine.validateField(50, maxRule).isValid).toBe(true)
      expect(validationEngine.validateField(100, maxRule).isValid).toBe(true)
      expect(validationEngine.validateField(150, maxRule).isValid).toBe(false)
    })

    it('should validate multiple rules', () => {
      const rules: ValidationRule[] = [
        { type: 'required' },
        { type: 'minLength', value: 3 },
        { type: 'maxLength', value: 10 }
      ]
      
      expect(validationEngine.validateField('', rules).isValid).toBe(false)
      expect(validationEngine.validateField('ab', rules).isValid).toBe(false)
      expect(validationEngine.validateField('abc', rules).isValid).toBe(true)
      expect(validationEngine.validateField('valid', rules).isValid).toBe(true)
      expect(validationEngine.validateField('this is too long', rules).isValid).toBe(false)
    })
  })

  describe('validateObject', () => {
    it('should validate required fields in objects', () => {
      const schema: JSONSchema7 = {
        type: 'object',
        required: ['name', 'email'],
        properties: {
          name: { type: 'string' },
          email: { type: 'string' },
          age: { type: 'number' }
        }
      }
      
      // Valid object
      const validData = { name: 'John', email: 'john@example.com', age: 30 }
      expect(validationEngine.validateObject(validData, schema).isValid).toBe(true)
      
      // Missing required field
      const invalidData = { name: 'John', age: 30 }
      const result = validationEngine.validateObject(invalidData, schema)
      expect(result.isValid).toBe(false)
      expect(result.errors).toHaveLength(1)
      expect(result.errors[0].field).toBe('email')
      expect(result.errors[0].code).toBe('REQUIRED')
    })

    it('should validate property constraints', () => {
      const schema: JSONSchema7 = {
        type: 'object',
        properties: {
          name: { 
            type: 'string',
            minLength: 2,
            maxLength: 50
          },
          age: {
            type: 'number',
            minimum: 0,
            maximum: 150
          }
        }
      }
      
      // Valid data
      expect(validationEngine.validateObject({ 
        name: 'John', 
        age: 30 
      }, schema).isValid).toBe(true)
      
      // Invalid name length
      const result1 = validationEngine.validateObject({ 
        name: 'J', 
        age: 30 
      }, schema)
      expect(result1.isValid).toBe(false)
      expect(result1.errors.some(e => e.code === 'MIN_LENGTH')).toBe(true)
      
      // Invalid age
      const result2 = validationEngine.validateObject({ 
        name: 'John', 
        age: 200 
      }, schema)
      expect(result2.isValid).toBe(false)
      expect(result2.errors.some(e => e.code === 'MAXIMUM')).toBe(true)
    })

    it('should validate enum constraints', () => {
      const schema: JSONSchema7 = {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['active', 'inactive', 'pending']
          }
        }
      }
      
      expect(validationEngine.validateObject({ status: 'active' }, schema).isValid).toBe(true)
      expect(validationEngine.validateObject({ status: 'invalid' }, schema).isValid).toBe(false)
    })
  })

  describe('generateErrorMessage', () => {
    it('should generate readable error messages', () => {
      const error = {
        field: 'email',
        message: 'Invalid email format',
        code: 'EMAIL_FORMAT'
      }
      
      const message = validationEngine.generateErrorMessage(error)
      expect(message).toBe('Invalid email format')
    })

    it('should provide fallback message when none provided', () => {
      const error = {
        field: 'name',
        message: '',
        code: 'REQUIRED'
      }
      
      const message = validationEngine.generateErrorMessage(error)
      expect(message).toBe('Validation failed for field: name')
    })
  })

  describe('format validation', () => {
    it('should validate email format', () => {
      const schema: JSONSchema7 = {
        type: 'object',
        properties: {
          email: {
            type: 'string',
            format: 'email'
          }
        }
      }
      
      expect(validationEngine.validateObject({ email: 'test@example.com' }, schema).isValid).toBe(true)
      expect(validationEngine.validateObject({ email: 'invalid-email' }, schema).isValid).toBe(false)
    })

    it('should validate URL format', () => {
      const schema: JSONSchema7 = {
        type: 'object',
        properties: {
          website: {
            type: 'string',
            format: 'url'
          }
        }
      }
      
      expect(validationEngine.validateObject({ website: 'https://example.com' }, schema).isValid).toBe(true)
      expect(validationEngine.validateObject({ website: 'not-a-url' }, schema).isValid).toBe(false)
    })

    it('should validate date format', () => {
      const schema: JSONSchema7 = {
        type: 'object',
        properties: {
          birthDate: {
            type: 'string',
            format: 'date'
          }
        }
      }
      
      expect(validationEngine.validateObject({ birthDate: '2023-12-25' }, schema).isValid).toBe(true)
      expect(validationEngine.validateObject({ birthDate: '2023-25-12' }, schema).isValid).toBe(false)
      expect(validationEngine.validateObject({ birthDate: 'not-a-date' }, schema).isValid).toBe(false)
    })
  })
})
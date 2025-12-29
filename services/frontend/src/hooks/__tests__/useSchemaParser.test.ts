import { renderHook } from '@testing-library/react'
import { JSONSchema7 } from 'json-schema'
import { useSchemaParser } from '../useSchemaParser'
import { FieldType } from '../../types'

describe('useSchemaParser', () => {
  it('should parse a simple string field schema', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          title: 'Full Name',
          minLength: 2,
          maxLength: 50
        }
      },
      required: ['name']
    }

    const { result } = renderHook(() => useSchemaParser(schema))
    
    expect(result.current.fields).toHaveLength(1)
    expect(result.current.fields[0]).toMatchObject({
      type: FieldType.STRING,
      key: 'name',
      label: 'Full Name',
      required: true,
      validationRules: [
        { type: 'minLength', value: 2 },
        { type: 'maxLength', value: 50 }
      ]
    })
  })

  it('should parse multiple field types', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        name: { type: 'string' },
        age: { type: 'number', minimum: 0, maximum: 120 },
        active: { type: 'boolean' },
        role: { type: 'string', enum: ['admin', 'user', 'guest'] }
      },
      required: ['name', 'age']
    }

    const { result } = renderHook(() => useSchemaParser(schema))
    
    expect(result.current.fields).toHaveLength(4)
    
    const nameField = result.current.fields.find(f => f.key === 'name')
    expect(nameField?.type).toBe(FieldType.STRING)
    expect(nameField?.required).toBe(true)
    
    const ageField = result.current.fields.find(f => f.key === 'age')
    expect(ageField?.type).toBe(FieldType.NUMBER)
    expect(ageField?.required).toBe(true)
    expect(ageField?.validationRules).toEqual([
      { type: 'minimum', value: 0, message: 'Minimum value is 0' },
      { type: 'maximum', value: 120, message: 'Maximum value is 120' }
    ])
    
    const activeField = result.current.fields.find(f => f.key === 'active')
    expect(activeField?.type).toBe(FieldType.BOOLEAN)
    expect(activeField?.required).toBe(false)
    
    const roleField = result.current.fields.find(f => f.key === 'role')
    expect(roleField?.type).toBe(FieldType.ENUM)
    expect(roleField?.required).toBe(false)
  })

  it('should parse nested object fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        address: {
          type: 'object',
          properties: {
            street: { type: 'string' },
            city: { type: 'string' },
            zipCode: { type: 'string', pattern: '^\\d{5}$' }
          },
          required: ['street', 'city']
        }
      }
    }

    const { result } = renderHook(() => useSchemaParser(schema))
    
    expect(result.current.fields).toHaveLength(1)
    
    const addressField = result.current.fields[0]
    expect(addressField.type).toBe(FieldType.OBJECT)
    expect(addressField.children).toHaveLength(3)
    
    const streetField = addressField.children?.find(f => f.key === 'street')
    expect(streetField?.required).toBe(true)
    
    const zipField = addressField.children?.find(f => f.key === 'zipCode')
    expect(zipField?.validationRules).toEqual([
      { type: 'pattern', value: '^\\d{5}$', message: 'Value does not match required pattern' }
    ])
  })

  it('should parse array fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        tags: {
          type: 'array',
          items: {
            type: 'string'
          }
        }
      }
    }

    const { result } = renderHook(() => useSchemaParser(schema))
    
    expect(result.current.fields).toHaveLength(1)
    
    const tagsField = result.current.fields[0]
    expect(tagsField.type).toBe(FieldType.ARRAY)
    expect(tagsField.children).toHaveLength(1)
    expect(tagsField.children?.[0].type).toBe(FieldType.STRING)
  })

  it('should handle format-specific string types', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        email: { type: 'string', format: 'email' },
        website: { type: 'string', format: 'uri' },
        birthDate: { type: 'string', format: 'date' }
      }
    }

    const { result } = renderHook(() => useSchemaParser(schema))
    
    const emailField = result.current.fields.find(f => f.key === 'email')
    expect(emailField?.type).toBe(FieldType.EMAIL)
    
    const websiteField = result.current.fields.find(f => f.key === 'website')
    expect(websiteField?.type).toBe(FieldType.URL)
    
    const birthDateField = result.current.fields.find(f => f.key === 'birthDate')
    expect(birthDateField?.type).toBe(FieldType.DATE)
  })

  it('should extract UI hints from schema extensions', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          'ui:placeholder': 'Enter your name',
          'ui:disabled': true
        } as any
      }
    }

    const { result } = renderHook(() => useSchemaParser(schema))
    
    const nameField = result.current.fields[0]
    expect(nameField.uiHints.placeholder).toBe('Enter your name')
    expect(nameField.uiHints.disabled).toBe(true)
  })
})
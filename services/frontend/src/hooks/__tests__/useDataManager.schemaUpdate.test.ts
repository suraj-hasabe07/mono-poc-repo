import { renderHook, act } from '@testing-library/react'
import { useDataManager } from '../useDataManager'
import { JSONSchema7 } from 'json-schema'
import { ParsedSchema, FieldType } from '../../types'

describe('useDataManager - Schema Update Handling', () => {
  const initialSchema: JSONSchema7 = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      age: { type: 'number' },
      email: { type: 'string', format: 'email' }
    },
    required: ['name']
  }

  const initialParsedSchema: ParsedSchema = {
    fields: [
      {
        type: FieldType.STRING,
        key: 'name',
        label: 'Name',
        required: true,
        validationRules: [],
        uiHints: {}
      },
      {
        type: FieldType.NUMBER,
        key: 'age',
        label: 'Age',
        required: false,
        validationRules: [],
        uiHints: {}
      },
      {
        type: FieldType.EMAIL,
        key: 'email',
        label: 'Email',
        required: false,
        validationRules: [],
        uiHints: {}
      }
    ],
    validationSchema: initialSchema,
    uiLayout: { columns: 1, spacing: 'normal', grouping: 'none' }
  }

  const updatedSchema: JSONSchema7 = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      phone: { type: 'string' }, // New field
      address: { // New nested field
        type: 'object',
        properties: {
          street: { type: 'string' },
          city: { type: 'string' }
        }
      }
    },
    required: ['name', 'phone']
  }

  const updatedParsedSchema: ParsedSchema = {
    fields: [
      {
        type: FieldType.STRING,
        key: 'name',
        label: 'Name',
        required: true,
        validationRules: [],
        uiHints: {}
      },
      {
        type: FieldType.STRING,
        key: 'phone',
        label: 'Phone',
        required: true,
        validationRules: [],
        uiHints: {}
      },
      {
        type: FieldType.OBJECT,
        key: 'address',
        label: 'Address',
        required: false,
        validationRules: [],
        uiHints: {},
        children: [
          {
            type: FieldType.STRING,
            key: 'street',
            label: 'Street',
            required: false,
            validationRules: [],
            uiHints: {}
          },
          {
            type: FieldType.STRING,
            key: 'city',
            label: 'City',
            required: false,
            validationRules: [],
            uiHints: {}
          }
        ]
      }
    ],
    validationSchema: updatedSchema,
    uiLayout: { columns: 1, spacing: 'normal', grouping: 'none' }
  }

  it('should preserve compatible data when schema is updated', () => {
    const initialData = {
      name: 'John Doe',
      age: 30,
      email: 'john@example.com'
    }

    const { result } = renderHook(() =>
      useDataManager({
        initialData,
        schema: initialSchema
      })
    )

    // Verify initial data is set
    expect(result.current.formState.data).toEqual(initialData)

    // Update schema - age and email fields are removed, phone and address are added
    act(() => {
      result.current.handleSchemaUpdate(updatedSchema, updatedParsedSchema)
    })

    // Should preserve compatible data (name) and remove incompatible data (age, email)
    expect(result.current.formState.data).toEqual({
      name: 'John Doe' // Only name is preserved as it exists in both schemas
    })
  })

  it('should clean up errors for removed fields', () => {
    const { result } = renderHook(() =>
      useDataManager({
        initialData: { name: '', age: -1, email: 'invalid' },
        schema: initialSchema
      })
    )

    // Add some errors for fields
    act(() => {
      result.current.updateFieldError('age', 'Age must be positive')
      result.current.updateFieldError('email', 'Invalid email format')
    })

    expect(result.current.formState.errors).toEqual({
      age: 'Age must be positive',
      email: 'Invalid email format'
    })

    // Update schema - age and email fields are removed
    act(() => {
      result.current.handleSchemaUpdate(updatedSchema, updatedParsedSchema)
    })

    // Errors for removed fields should be cleaned up
    expect(result.current.formState.errors).toEqual({})
  })

  it('should clean up touched state for removed fields', () => {
    const { result } = renderHook(() =>
      useDataManager({
        initialData: { name: 'John', age: 30, email: 'john@example.com' },
        schema: initialSchema
      })
    )

    // Mark fields as touched
    act(() => {
      result.current.setFieldTouched('name', true)
      result.current.setFieldTouched('age', true)
      result.current.setFieldTouched('email', true)
    })

    expect(result.current.formState.touched).toEqual({
      name: true,
      age: true,
      email: true
    })

    // Update schema - age and email fields are removed
    act(() => {
      result.current.handleSchemaUpdate(updatedSchema, updatedParsedSchema)
    })

    // Touched state for removed fields should be cleaned up
    expect(result.current.formState.touched).toEqual({
      name: true // Only name remains as it exists in both schemas
    })
  })

  it('should handle nested object preservation correctly', () => {
    const nestedSchema: JSONSchema7 = {
      type: 'object',
      properties: {
        user: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            profile: {
              type: 'object',
              properties: {
                bio: { type: 'string' },
                age: { type: 'number' }
              }
            }
          }
        }
      }
    }

    const nestedParsedSchema: ParsedSchema = {
      fields: [
        {
          type: FieldType.OBJECT,
          key: 'user',
          label: 'User',
          required: false,
          validationRules: [],
          uiHints: {},
          children: [
            {
              type: FieldType.STRING,
              key: 'name',
              label: 'Name',
              required: false,
              validationRules: [],
              uiHints: {}
            },
            {
              type: FieldType.OBJECT,
              key: 'profile',
              label: 'Profile',
              required: false,
              validationRules: [],
              uiHints: {},
              children: [
                {
                  type: FieldType.STRING,
                  key: 'bio',
                  label: 'Bio',
                  required: false,
                  validationRules: [],
                  uiHints: {}
                }
              ]
            }
          ]
        }
      ],
      validationSchema: nestedSchema,
      uiLayout: { columns: 1, spacing: 'normal', grouping: 'none' }
    }

    const initialData = {
      user: {
        name: 'John Doe',
        profile: {
          bio: 'Software Developer',
          age: 30 // This will be removed in updated schema
        }
      }
    }

    const { result } = renderHook(() =>
      useDataManager({
        initialData,
        schema: initialSchema
      })
    )

    // Update to nested schema that removes the age field
    act(() => {
      result.current.handleSchemaUpdate(nestedSchema, nestedParsedSchema)
    })

    // Should preserve nested structure but remove incompatible fields
    expect(result.current.formState.data).toEqual({
      user: {
        name: 'John Doe',
        profile: {
          bio: 'Software Developer'
          // age is removed as it doesn't exist in the new schema
        }
      }
    })
  })

  it('should call onDataChange callback after schema update', () => {
    const onDataChange = jest.fn()
    const initialData = { name: 'John', age: 30 }

    const { result } = renderHook(() =>
      useDataManager({
        initialData,
        onDataChange,
        schema: initialSchema
      })
    )

    // Clear previous calls
    onDataChange.mockClear()

    // Update schema
    act(() => {
      result.current.handleSchemaUpdate(updatedSchema, updatedParsedSchema)
    })

    // Should call onDataChange with preserved data and validity
    expect(onDataChange).toHaveBeenCalledWith(
      { name: 'John' }, // Preserved data
      false // Invalid because phone is required but missing
    )
  })
})
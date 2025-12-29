import { renderHook, act } from '@testing-library/react'
import { JSONSchema7 } from 'json-schema'
import { useDataManager } from '../useDataManager'

describe('useDataManager', () => {
  const mockSchema: JSONSchema7 = {
    type: 'object',
    properties: {
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      age: { type: 'number', minimum: 0 },
      profile: {
        type: 'object',
        properties: {
          bio: { type: 'string' },
          website: { type: 'string' }
        }
      }
    },
    required: ['name', 'email']
  }

  const initialData = {
    name: 'John Doe',
    email: 'john@example.com',
    age: 30,
    profile: {
      bio: 'Software developer',
      website: 'https://johndoe.com'
    }
  }

  describe('initialization', () => {
    it('should initialize with provided initial data', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      expect(result.current.formState.data).toEqual(initialData)
      expect(result.current.formState.isDirty).toBe(false)
      expect(result.current.formState.isValid).toBe(true)
    })

    it('should initialize with empty data when no initial data provided', () => {
      const { result } = renderHook(() => useDataManager())

      expect(result.current.formState.data).toEqual({})
      expect(result.current.formState.isDirty).toBe(false)
    })

    it('should initialize field states from initial data', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      expect(result.current.fieldStates.name).toEqual({
        value: 'John Doe',
        touched: false,
        focused: false
      })
      expect(result.current.fieldStates['profile.bio']).toEqual({
        value: 'Software developer',
        touched: false,
        focused: false
      })
    })
  })

  describe('field updates', () => {
    it('should update field value and mark form as dirty', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.updateField('name', 'Jane Doe')
      })

      expect(result.current.formState.data.name).toBe('Jane Doe')
      expect(result.current.formState.isDirty).toBe(true)
      expect(result.current.fieldStates.name.value).toBe('Jane Doe')
      expect(result.current.fieldStates.name.touched).toBe(true)
    })

    it('should update nested field values using dot notation', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.updateField('profile.bio', 'Updated bio')
      })

      expect(result.current.formState.data.profile.bio).toBe('Updated bio')
      expect(result.current.fieldStates['profile.bio'].value).toBe('Updated bio')
    })

    it('should call onDataChange callback when field is updated', () => {
      const onDataChange = jest.fn()
      const { result } = renderHook(() => 
        useDataManager({ initialData, onDataChange, schema: mockSchema })
      )

      act(() => {
        result.current.updateField('name', 'Jane Doe')
      })

      expect(onDataChange).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Jane Doe' }),
        true
      )
    })
  })

  describe('field error management', () => {
    it('should update field error state', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.updateFieldError('name', 'Name is required')
      })

      expect(result.current.formState.errors.name).toBe('Name is required')
      expect(result.current.fieldStates.name.error).toBe('Name is required')
      expect(result.current.formState.isValid).toBe(false)
    })

    it('should clear field error when error is undefined', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.updateFieldError('name', 'Name is required')
      })

      act(() => {
        result.current.updateFieldError('name', undefined)
      })

      expect(result.current.formState.errors.name).toBeUndefined()
      expect(result.current.fieldStates.name.error).toBeUndefined()
    })
  })

  describe('field state management', () => {
    it('should set field touched state', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.setFieldTouched('name', true)
      })

      expect(result.current.formState.touched.name).toBe(true)
      expect(result.current.fieldStates.name.touched).toBe(true)
    })

    it('should set field focused state', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.setFieldFocused('name', true)
      })

      expect(result.current.fieldStates.name.focused).toBe(true)
    })
  })

  describe('form reset', () => {
    it('should reset form to initial state', () => {
      const onDataChange = jest.fn()
      const { result } = renderHook(() => 
        useDataManager({ initialData, onDataChange })
      )

      // Make some changes
      act(() => {
        result.current.updateField('name', 'Jane Doe')
        result.current.updateFieldError('email', 'Invalid email')
        result.current.setFieldTouched('name', true)
      })

      // Reset form
      act(() => {
        result.current.resetForm()
      })

      expect(result.current.formState.data).toEqual(initialData)
      expect(result.current.formState.isDirty).toBe(false)
      expect(result.current.formState.errors).toEqual({})
      expect(result.current.formState.touched).toEqual({})
      expect(result.current.fieldStates.name.touched).toBe(false)
      expect(onDataChange).toHaveBeenCalledWith(initialData, true)
    })
  })

  describe('programmatic data updates', () => {
    it('should set entire form data', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      const newData = {
        name: 'Alice Smith',
        email: 'alice@example.com',
        age: 25
      }

      act(() => {
        result.current.setFormData(newData)
      })

      expect(result.current.formState.data).toEqual(newData)
      expect(result.current.formState.isDirty).toBe(true)
      expect(result.current.formState.errors).toEqual({})
    })
  })

  describe('field value getters and setters', () => {
    it('should get field value by key', () => {
      const testData = {
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
        profile: {
          bio: 'Software developer',
          website: 'https://johndoe.com'
        }
      }
      const { result } = renderHook(() => useDataManager({ initialData: testData }))

      expect(result.current.getFieldValue('name')).toBe('John Doe')
      expect(result.current.getFieldValue('profile.bio')).toBe('Software developer')
    })

    it('should set field value by key', () => {
      const testData = {
        name: 'John Doe',
        email: 'john@example.com',
        age: 30,
        profile: {
          bio: 'Software developer',
          website: 'https://johndoe.com'
        }
      }
      const { result } = renderHook(() => useDataManager({ initialData: testData }))

      act(() => {
        result.current.setFieldValue('name', 'Jane Doe')
      })

      expect(result.current.getFieldValue('name')).toBe('Jane Doe')
    })
  })

  describe('validation helpers', () => {
    it('should check if field is valid', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      expect(result.current.isFieldValid('name')).toBe(true)

      act(() => {
        result.current.updateFieldError('name', 'Error message')
      })

      expect(result.current.isFieldValid('name')).toBe(false)
    })

    it('should validate entire form', () => {
      const { result } = renderHook(() => useDataManager({ initialData, schema: mockSchema }))

      expect(result.current.validateForm()).toBe(true)

      act(() => {
        result.current.updateFieldError('name', 'Error message')
      })

      expect(result.current.validateForm()).toBe(false)
    })
  })

  describe('data synchronization', () => {
    it('should immediately update output data when field changes', () => {
      const onDataChange = jest.fn()
      const { result } = renderHook(() => 
        useDataManager({ initialData, onDataChange })
      )

      act(() => {
        result.current.updateField('name', 'Updated Name')
      })

      // Verify data is immediately available
      expect(result.current.formState.data.name).toBe('Updated Name')
      expect(onDataChange).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Updated Name' }),
        expect.any(Boolean)
      )
    })

    it('should preserve hierarchical structure in output data', () => {
      const { result } = renderHook(() => useDataManager({ initialData }))

      act(() => {
        result.current.updateField('profile.bio', 'New bio')
        result.current.updateField('profile.website', 'https://newsite.com')
      })

      expect(result.current.formState.data.profile).toEqual({
        bio: 'New bio',
        website: 'https://newsite.com'
      })
    })
  })
})
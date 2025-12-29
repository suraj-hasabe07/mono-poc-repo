import { useState, useCallback, useMemo, useRef, useEffect } from 'react'
import { JSONSchema7 } from 'json-schema'
import { FormState, FieldState, ParsedSchema, FieldConfig } from '../types'

export interface DataManagerOptions {
  initialData?: any
  onDataChange?: (data: any, isValid: boolean) => void
  schema?: JSONSchema7
}

export interface DataManager {
  formState: FormState
  fieldStates: Record<string, FieldState>
  updateField: (fieldKey: string, value: any) => void
  updateFieldError: (fieldKey: string, error?: string) => void
  setFieldTouched: (fieldKey: string, touched: boolean) => void
  setFieldFocused: (fieldKey: string, focused: boolean) => void
  resetForm: () => void
  setFormData: (data: any) => void
  getFieldValue: (fieldKey: string) => any
  setFieldValue: (fieldKey: string, value: any) => void
  isFieldValid: (fieldKey: string) => boolean
  validateForm: () => boolean
  handleSchemaUpdate: (newSchema: JSONSchema7, parsedSchema: ParsedSchema) => void
}

/**
 * Hook for managing form data state, change tracking, and synchronization
 * Implements form state management with React hooks, data change tracking,
 * and form reset functionality
 */
export const useDataManager = (options: DataManagerOptions = {}): DataManager => {
  const { initialData = {}, onDataChange, schema } = options
  
  // Store initial data for reset functionality
  const initialDataRef = useRef(initialData)
  const onDataChangeRef = useRef(onDataChange)
  
  // Update refs when props change
  useEffect(() => {
    initialDataRef.current = initialData
  }, [initialData])
  
  useEffect(() => {
    onDataChangeRef.current = onDataChange
  }, [onDataChange])

  

  // Main form state
  const [formState, setFormState] = useState<FormState>(() => ({
    data: { ...initialData },
    errors: {},
    touched: {},
    isValid: true,
    isDirty: false
  }))

  // Individual field states for UI management
  const [fieldStates, setFieldStates] = useState<Record<string, FieldState>>(() => {
    const states: Record<string, FieldState> = {}
    
    // Initialize field states from initial data
    const initializeFieldStates = (data: any, prefix = '') => {
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        Object.keys(data).forEach(key => {
          const fieldKey = prefix ? `${prefix}.${key}` : key
          const value = data[key]
          
          states[fieldKey] = {
            value,
            touched: false,
            focused: false
          }
          
          // Recursively initialize nested objects
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            initializeFieldStates(value, fieldKey)
          }
        })
      }
    }
    
    initializeFieldStates(initialData)
    return states
  })
// Call onDataChange when form state changes (after render is complete)
  useEffect(() => {
    if (onDataChangeRef.current) {
      const hasErrors = Object.keys(formState.errors).some(key => formState.errors[key])
      const isValid = !hasErrors && validateRequiredFields(formState.data, schema)
      onDataChangeRef.current(formState.data, isValid)
    }
  }, [formState, schema])
  /**
   * Update a field value and synchronize form state
   */
  const updateField = useCallback((fieldKey: string, value: any) => {
    setFormState(prevState => {
      const newData = { ...prevState.data }
      
      // Set nested field value using dot notation
      setNestedValue(newData, fieldKey, value)
      
      // Check if form is dirty (different from initial data)
      const isDirty = !deepEqual(newData, initialDataRef.current)
      
      return {
        ...prevState,
        data: newData,
        isDirty
      }
    })

    // Update field state
    setFieldStates(prevStates => ({
      ...prevStates,
      [fieldKey]: {
        ...prevStates[fieldKey],
        value,
        touched: true
      }
    }))
  }, [schema])

  /**
   * Update field error state
   */
  const updateFieldError = useCallback((fieldKey: string, error?: string) => {
    setFormState(prevState => {
      const newErrors = { ...prevState.errors }
      
      if (error) {
        newErrors[fieldKey] = error
      } else {
        delete newErrors[fieldKey]
      }
      
      const hasErrors = Object.keys(newErrors).some(key => newErrors[key])
      const isValid = !hasErrors && validateRequiredFields(prevState.data, schema)
      
      return {
        ...prevState,
        errors: newErrors,
        isValid
      }
    })

    // Update field state error
    setFieldStates(prevStates => ({
      ...prevStates,
      [fieldKey]: {
        ...prevStates[fieldKey],
        error
      }
    }))
  }, [schema])

  /**
   * Set field touched state
   */
  const setFieldTouched = useCallback((fieldKey: string, touched: boolean) => {
    setFormState(prevState => ({
      ...prevState,
      touched: {
        ...prevState.touched,
        [fieldKey]: touched
      }
    }))

    setFieldStates(prevStates => ({
      ...prevStates,
      [fieldKey]: {
        ...prevStates[fieldKey],
        touched
      }
    }))
  }, [])

  /**
   * Set field focused state
   */
  const setFieldFocused = useCallback((fieldKey: string, focused: boolean) => {
    setFieldStates(prevStates => ({
      ...prevStates,
      [fieldKey]: {
        ...prevStates[fieldKey],
        focused
      }
    }))
  }, [])

  /**
   * Reset form to initial state
   */
  const resetForm = useCallback(() => {
    const initialData = initialDataRef.current
    
    setFormState({
      data: { ...initialData },
      errors: {},
      touched: {},
      isValid: true,
      isDirty: false
    })

    // Reset field states
    const newFieldStates: Record<string, FieldState> = {}
    const initializeFieldStates = (data: any, prefix = '') => {
      if (data && typeof data === 'object' && !Array.isArray(data)) {
        Object.keys(data).forEach(key => {
          const fieldKey = prefix ? `${prefix}.${key}` : key
          const value = data[key]
          
          newFieldStates[fieldKey] = {
            value,
            touched: false,
            focused: false
          }
          
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            initializeFieldStates(value, fieldKey)
          }
        })
      }
    }
    
    initializeFieldStates(initialData)
    setFieldStates(newFieldStates)
  }, [])

  /**
   * Set entire form data (useful for programmatic updates)
   */
  const setFormData = useCallback((data: any) => {
    setFormState(prevState => {
      const isDirty = !deepEqual(data, initialDataRef.current)
      const isValid = validateRequiredFields(data, schema)
      
      return {
        ...prevState,
        data: { ...data },
        isDirty,
        isValid,
        errors: {} // Clear errors when setting new data
      }
    })

    // Update field states
    const newFieldStates: Record<string, FieldState> = {}
    const initializeFieldStates = (formData: any, prefix = '') => {
      if (formData && typeof formData === 'object' && !Array.isArray(formData)) {
        Object.keys(formData).forEach(key => {
          const fieldKey = prefix ? `${prefix}.${key}` : key
          const value = formData[key]
          
          newFieldStates[fieldKey] = {
            value,
            touched: false,
            focused: false
          }
          
          if (value && typeof value === 'object' && !Array.isArray(value)) {
            initializeFieldStates(value, fieldKey)
          }
        })
      }
    }
    
    initializeFieldStates(data)
    setFieldStates(newFieldStates)
  }, [schema])

  /**
   * Get field value by key (supports dot notation)
   */
  const getFieldValue = useCallback((fieldKey: string): any => {
    return getNestedValue(formState.data, fieldKey)
  }, [formState.data])

  /**
   * Set field value by key (supports dot notation)
   */
  const setFieldValue = useCallback((fieldKey: string, value: any) => {
    updateField(fieldKey, value)
  }, [updateField])

  /**
   * Check if a field is valid (no error)
   */
  const isFieldValid = useCallback((fieldKey: string): boolean => {
    return !formState.errors[fieldKey]
  }, [formState.errors])

  /**
   * Validate entire form
   */
  const validateForm = useCallback((): boolean => {
    const hasErrors = Object.keys(formState.errors).some(key => formState.errors[key])
    const hasRequiredFields = validateRequiredFields(formState.data, schema)
    return !hasErrors && hasRequiredFields
  }, [formState.errors, formState.data, schema])

  /**
   * Handle schema updates by preserving compatible data and cleaning up removed fields
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   */
  const handleSchemaUpdate = useCallback((newSchema: JSONSchema7, parsedSchema: ParsedSchema) => {
    setFormState(prevState => {
      // Preserve compatible existing data during schema updates
      const preservedData = preserveCompatibleData(prevState.data, parsedSchema.fields)
      
      // Clear errors for fields that no longer exist
      const newErrors = cleanupRemovedFieldErrors(prevState.errors, parsedSchema.fields)
      
      // Clear touched state for fields that no longer exist
      const newTouched = cleanupRemovedFieldTouched(prevState.touched, parsedSchema.fields)
      
      // Validate the preserved data against the new schema
      const isValid = validateRequiredFields(preservedData, newSchema) && 
                     Object.keys(newErrors).length === 0
      
      return {
        ...prevState,
        data: preservedData,
        errors: newErrors,
        touched: newTouched,
        isValid
      }
    })

    // Update field states to match new schema
    setFieldStates(prevStates => {
      const newFieldStates: Record<string, FieldState> = {}
      
      // Initialize field states for new schema fields
      const initializeFieldStatesFromSchema = (fields: FieldConfig[], data: any, prefix = '') => {
        fields.forEach(field => {
          const fieldKey = prefix ? `${prefix}.${field.key}` : field.key
          const value = getNestedValue(data, fieldKey)
          
          newFieldStates[fieldKey] = {
            value: value !== undefined ? value : getDefaultValueForField(field),
            touched: prevStates[fieldKey]?.touched || false,
            focused: prevStates[fieldKey]?.focused || false
          }
          
          // Handle nested fields
          if (field.children) {
            initializeFieldStatesFromSchema(field.children, data, fieldKey)
          }
        })
      }
      
      initializeFieldStatesFromSchema(parsedSchema.fields, formState.data)
      return newFieldStates
    })
  }, [formState.data])

  // Memoized return object
  return useMemo(() => ({
    formState,
    fieldStates,
    updateField,
    updateFieldError,
    setFieldTouched,
    setFieldFocused,
    resetForm,
    setFormData,
    getFieldValue,
    setFieldValue,
    isFieldValid,
    validateForm,
    handleSchemaUpdate
  }), [
    formState,
    fieldStates,
    updateField,
    updateFieldError,
    setFieldTouched,
    setFieldFocused,
    resetForm,
    setFormData,
    getFieldValue,
    setFieldValue,
    isFieldValid,
    validateForm,
    handleSchemaUpdate
  ])
}

/**
 * Helper function to set nested object values using dot notation
 */
function setNestedValue(obj: any, path: string, value: any): void {
  const keys = path.split('.')
  let current = obj
  
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i]
    if (!(key in current) || typeof current[key] !== 'object' || Array.isArray(current[key])) {
      current[key] = {}
    }
    current = current[key]
  }
  
  current[keys[keys.length - 1]] = value
}

/**
 * Helper function to get nested object values using dot notation
 */
function getNestedValue(obj: any, path: string): any {
  const keys = path.split('.')
  let current = obj
  
  for (const key of keys) {
    if (current == null || typeof current !== 'object') {
      return undefined
    }
    current = current[key]
  }
  
  return current
}

/**
 * Deep equality check for objects
 */
function deepEqual(obj1: any, obj2: any): boolean {
  if (obj1 === obj2) return true
  
  if (obj1 == null || obj2 == null) return obj1 === obj2
  
  if (typeof obj1 !== typeof obj2) return false
  
  if (typeof obj1 !== 'object') return obj1 === obj2
  
  if (Array.isArray(obj1) !== Array.isArray(obj2)) return false
  
  if (Array.isArray(obj1)) {
    if (obj1.length !== obj2.length) return false
    for (let i = 0; i < obj1.length; i++) {
      if (!deepEqual(obj1[i], obj2[i])) return false
    }
    return true
  }
  
  const keys1 = Object.keys(obj1)
  const keys2 = Object.keys(obj2)
  
  if (keys1.length !== keys2.length) return false
  
  for (const key of keys1) {
    if (!keys2.includes(key)) return false
    if (!deepEqual(obj1[key], obj2[key])) return false
  }
  
  return true
}

/**
 * Validate required fields based on schema
 */
function validateRequiredFields(data: any, schema?: JSONSchema7): boolean {
  if (!schema || !schema.required) return true
  
  for (const requiredField of schema.required) {
    const value = getNestedValue(data, requiredField)
    if (value === undefined || value === null || value === '' ||
        (Array.isArray(value) && value.length === 0) ||
        (typeof value === 'object' && Object.keys(value).length === 0)) {
      return false
    }
  }
  
  return true
}

/**
 * Preserve compatible existing data when schema changes
 * Requirements: 5.2, 5.4
 */
function preserveCompatibleData(existingData: any, newFields: FieldConfig[]): any {
  const preservedData: any = {}
  
  // Create a map of valid field keys from the new schema
  const validFieldKeys = new Set<string>()
  
  const collectFieldKeys = (fields: FieldConfig[], prefix = '') => {
    fields.forEach(field => {
      const fieldKey = prefix ? `${prefix}.${field.key}` : field.key
      validFieldKeys.add(fieldKey)
      
      // Recursively collect nested field keys
      if (field.children) {
        collectFieldKeys(field.children, fieldKey)
      }
    })
  }
  
  collectFieldKeys(newFields)
  
  // Preserve data for fields that still exist in the new schema
  const preserveNestedData = (data: any, targetObj: any, prefix = '') => {
    if (!data || typeof data !== 'object') return
    
    Object.keys(data).forEach(key => {
      const fieldKey = prefix ? `${prefix}.${key}` : key
      
      if (validFieldKeys.has(fieldKey)) {
        // Field exists in new schema, preserve the value
        if (typeof data[key] === 'object' && !Array.isArray(data[key]) && data[key] !== null) {
          // Nested object - recursively preserve
          targetObj[key] = {}
          preserveNestedData(data[key], targetObj[key], fieldKey)
        } else {
          // Primitive value or array - preserve as-is
          targetObj[key] = data[key]
        }
      }
      // If field doesn't exist in new schema, it's removed and not preserved
    })
  }
  
  preserveNestedData(existingData, preservedData)
  return preservedData
}

/**
 * Clean up errors for fields that no longer exist in the schema
 * Requirements: 5.3
 */
function cleanupRemovedFieldErrors(existingErrors: Record<string, string>, newFields: FieldConfig[]): Record<string, string> {
  const validFieldKeys = new Set<string>()
  
  const collectFieldKeys = (fields: FieldConfig[], prefix = '') => {
    fields.forEach(field => {
      const fieldKey = prefix ? `${prefix}.${field.key}` : field.key
      validFieldKeys.add(fieldKey)
      
      if (field.children) {
        collectFieldKeys(field.children, fieldKey)
      }
    })
  }
  
  collectFieldKeys(newFields)
  
  // Keep only errors for fields that still exist
  const cleanedErrors: Record<string, string> = {}
  Object.keys(existingErrors).forEach(fieldKey => {
    if (validFieldKeys.has(fieldKey)) {
      cleanedErrors[fieldKey] = existingErrors[fieldKey]
    }
  })
  
  return cleanedErrors
}

/**
 * Clean up touched state for fields that no longer exist in the schema
 * Requirements: 5.3
 */
function cleanupRemovedFieldTouched(existingTouched: Record<string, boolean>, newFields: FieldConfig[]): Record<string, boolean> {
  const validFieldKeys = new Set<string>()
  
  const collectFieldKeys = (fields: FieldConfig[], prefix = '') => {
    fields.forEach(field => {
      const fieldKey = prefix ? `${prefix}.${field.key}` : field.key
      validFieldKeys.add(fieldKey)
      
      if (field.children) {
        collectFieldKeys(field.children, fieldKey)
      }
    })
  }
  
  collectFieldKeys(newFields)
  
  // Keep only touched state for fields that still exist
  const cleanedTouched: Record<string, boolean> = {}
  Object.keys(existingTouched).forEach(fieldKey => {
    if (validFieldKeys.has(fieldKey)) {
      cleanedTouched[fieldKey] = existingTouched[fieldKey]
    }
  })
  
  return cleanedTouched
}

/**
 * Get default value for a field based on its type
 * Requirements: 5.2
 */
function getDefaultValueForField(field: FieldConfig): any {
  switch (field.type) {
    case 'string':
    case 'email':
    case 'url':
    case 'date':
      return ''
    case 'number':
    case 'integer':
      return 0
    case 'boolean':
      return false
    case 'array':
      return []
    case 'object':
      return {}
    case 'enum':
      return field.enumOptions && field.enumOptions.length > 0 ? field.enumOptions[0] : ''
    default:
      return ''
  }
}
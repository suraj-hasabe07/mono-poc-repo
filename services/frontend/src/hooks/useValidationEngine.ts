import { useCallback, useMemo, useRef } from 'react'
import { JSONSchema7 } from 'json-schema'
import {
  ValidationRule,
  ValidationResult,
  ValidationError,
  ValidationEngine,
  FieldType
} from '../types'

/**
 * Hook for form validation engine
 * Implements field-level validation logic, real-time validation with debouncing,
 * and error message generation
 */
export const useValidationEngine = (): ValidationEngine => {
  const debounceTimers = useRef<Map<string, NodeJS.Timeout>>(new Map())

  /**
   * Validate a single field value against its validation rules
   */
  const validateField = useCallback((value: any, rules: ValidationRule[]): ValidationResult => {
    const errors: ValidationError[] = []

    for (const rule of rules) {
      const error = validateRule(value, rule)
      if (error) {
        errors.push(error)
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }, [])

  /**
   * Validate an entire object against a JSON Schema
   */
  const validateObject = useCallback((data: any, schema: JSONSchema7): ValidationResult => {
    const errors: ValidationError[] = []

    // Validate required fields
    if (schema.required && Array.isArray(schema.required)) {
      for (const requiredField of schema.required) {
        if (data[requiredField] === undefined || data[requiredField] === null || data[requiredField] === '') {
          errors.push({
            field: requiredField,
            message: `${requiredField} is required`,
            code: 'REQUIRED'
          })
        }
      }
    }

    // Validate individual properties
    if (schema.properties && typeof schema.properties === 'object') {
      Object.entries(schema.properties).forEach(([key, property]) => {
        if (typeof property === 'boolean') return

        const value = data[key]
        if (value !== undefined && value !== null) {
          const fieldErrors = validateSchemaProperty(value, property, key)
          errors.push(...fieldErrors)
        }
      })
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }, [])

  /**
   * Generate a human-readable error message from a validation error
   */
  const generateErrorMessage = useCallback((error: ValidationError): string => {
    return error.message || `Validation failed for field: ${error.field}`
  }, [])

  /**
   * Validate with debouncing for real-time validation
   */
  const validateFieldDebounced = useCallback((
    fieldKey: string,
    value: any,
    rules: ValidationRule[],
    callback: (result: ValidationResult) => void,
    delay: number = 300
  ) => {
    // Clear existing timer for this field
    const existingTimer = debounceTimers.current.get(fieldKey)
    if (existingTimer) {
      clearTimeout(existingTimer)
    }

    // Set new timer
    const timer = setTimeout(() => {
      const result = validateField(value, rules)
      callback(result)
      debounceTimers.current.delete(fieldKey)
    }, delay)

    debounceTimers.current.set(fieldKey, timer)
  }, [validateField])

  return useMemo(() => ({
    validateField,
    validateObject,
    generateErrorMessage,
    validateFieldDebounced
  }), [validateField, validateObject, generateErrorMessage, validateFieldDebounced])
}

/**
 * Validate a single value against a validation rule
 */
function validateRule(value: any, rule: ValidationRule): ValidationError | null {
  switch (rule.type) {
    case 'required':
      if (value === undefined || value === null || value === '' || 
          (Array.isArray(value) && value.length === 0) ||
          (typeof value === 'object' && Object.keys(value).length === 0)) {
        return {
          field: '',
          message: rule.message || 'This field is required',
          code: 'REQUIRED'
        }
      }
      break

    case 'minLength':
      if (typeof value === 'string' && value.length < rule.value) {
        return {
          field: '',
          message: rule.message || `Minimum length is ${rule.value} characters`,
          code: 'MIN_LENGTH'
        }
      }
      break

    case 'maxLength':
      if (typeof value === 'string' && value.length > rule.value) {
        return {
          field: '',
          message: rule.message || `Maximum length is ${rule.value} characters`,
          code: 'MAX_LENGTH'
        }
      }
      break

    case 'pattern':
      if (typeof value === 'string') {
        const regex = new RegExp(rule.value)
        if (!regex.test(value)) {
          return {
            field: '',
            message: rule.message || 'Value does not match required pattern',
            code: 'PATTERN'
          }
        }
      }
      break

    case 'minimum':
      if (typeof value === 'number' && value < rule.value) {
        return {
          field: '',
          message: rule.message || `Minimum value is ${rule.value}`,
          code: 'MINIMUM'
        }
      }
      break

    case 'maximum':
      if (typeof value === 'number' && value > rule.value) {
        return {
          field: '',
          message: rule.message || `Maximum value is ${rule.value}`,
          code: 'MAXIMUM'
        }
      }
      break

    case 'custom':
      // Custom validation would be handled by a provided function
      if (typeof rule.value === 'function') {
        const isValid = rule.value(value)
        if (!isValid) {
          return {
            field: '',
            message: rule.message || 'Custom validation failed',
            code: 'CUSTOM'
          }
        }
      }
      break
  }

  return null
}

/**
 * Validate a value against a JSON Schema property
 */
function validateSchemaProperty(value: any, property: JSONSchema7, fieldKey: string): ValidationError[] {
  const errors: ValidationError[] = []

  // Type validation
  if (property.type) {
    const typeError = validateType(value, property.type, fieldKey)
    if (typeError) {
      errors.push(typeError)
    }
  }

  // String-specific validations
  if (property.type === 'string' && typeof value === 'string') {
    if (property.minLength !== undefined && value.length < property.minLength) {
      errors.push({
        field: fieldKey,
        message: `Minimum length is ${property.minLength} characters`,
        code: 'MIN_LENGTH'
      })
    }

    if (property.maxLength !== undefined && value.length > property.maxLength) {
      errors.push({
        field: fieldKey,
        message: `Maximum length is ${property.maxLength} characters`,
        code: 'MAX_LENGTH'
      })
    }

    if (property.pattern) {
      const regex = new RegExp(property.pattern)
      if (!regex.test(value)) {
        errors.push({
          field: fieldKey,
          message: 'Value does not match required pattern',
          code: 'PATTERN'
        })
      }
    }

    // Format validation
    if (property.format) {
      const formatError = validateFormat(value, property.format, fieldKey)
      if (formatError) {
        errors.push(formatError)
      }
    }
  }

  // Number-specific validations
  if ((property.type === 'number' || property.type === 'integer') && typeof value === 'number') {
    if (property.minimum !== undefined && value < property.minimum) {
      errors.push({
        field: fieldKey,
        message: `Minimum value is ${property.minimum}`,
        code: 'MINIMUM'
      })
    }

    if (property.maximum !== undefined && value > property.maximum) {
      errors.push({
        field: fieldKey,
        message: `Maximum value is ${property.maximum}`,
        code: 'MAXIMUM'
      })
    }

    if (property.type === 'integer' && !Number.isInteger(value)) {
      errors.push({
        field: fieldKey,
        message: 'Value must be an integer',
        code: 'INTEGER'
      })
    }
  }

  // Enum validation
  if (property.enum && !property.enum.includes(value)) {
    errors.push({
      field: fieldKey,
      message: `Value must be one of: ${property.enum.join(', ')}`,
      code: 'ENUM'
    })
  }

  // Array validation
  if (property.type === 'array' && Array.isArray(value)) {
    if (property.minItems !== undefined && value.length < property.minItems) {
      errors.push({
        field: fieldKey,
        message: `Minimum ${property.minItems} items required`,
        code: 'MIN_ITEMS'
      })
    }

    if (property.maxItems !== undefined && value.length > property.maxItems) {
      errors.push({
        field: fieldKey,
        message: `Maximum ${property.maxItems} items allowed`,
        code: 'MAX_ITEMS'
      })
    }
  }

  return errors
}

/**
 * Validate value type against JSON Schema type
 */
function validateType(value: any, expectedType: string | string[], fieldKey: string): ValidationError | null {
  const types = Array.isArray(expectedType) ? expectedType : [expectedType]
  
  for (const type of types) {
    switch (type) {
      case 'string':
        if (typeof value === 'string') return null
        break
      case 'number':
        if (typeof value === 'number' && !isNaN(value)) return null
        break
      case 'integer':
        if (typeof value === 'number' && Number.isInteger(value)) return null
        break
      case 'boolean':
        if (typeof value === 'boolean') return null
        break
      case 'array':
        if (Array.isArray(value)) return null
        break
      case 'object':
        if (typeof value === 'object' && value !== null && !Array.isArray(value)) return null
        break
      case 'null':
        if (value === null) return null
        break
    }
  }

  return {
    field: fieldKey,
    message: `Expected type ${types.join(' or ')}, got ${typeof value}`,
    code: 'TYPE'
  }
}

/**
 * Validate string format
 */
function validateFormat(value: string, format: string, fieldKey: string): ValidationError | null {
  switch (format) {
    case 'email':
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!emailRegex.test(value)) {
        return {
          field: fieldKey,
          message: 'Invalid email format',
          code: 'EMAIL_FORMAT'
        }
      }
      break

    case 'uri':
    case 'url':
      try {
        new URL(value)
      } catch {
        return {
          field: fieldKey,
          message: 'Invalid URL format',
          code: 'URL_FORMAT'
        }
      }
      break

    case 'date':
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/
      if (!dateRegex.test(value) || isNaN(Date.parse(value))) {
        return {
          field: fieldKey,
          message: 'Invalid date format (YYYY-MM-DD)',
          code: 'DATE_FORMAT'
        }
      }
      break

    case 'date-time':
      if (isNaN(Date.parse(value))) {
        return {
          field: fieldKey,
          message: 'Invalid date-time format',
          code: 'DATETIME_FORMAT'
        }
      }
      break
  }

  return null
}
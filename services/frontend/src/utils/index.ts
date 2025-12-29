import { FieldType, ValidationRule } from '@/types'
import { JSONSchema7 } from 'json-schema'

/**
 * Utility function to infer field type from JSON Schema property
 */
export function inferFieldType(property: JSONSchema7): FieldType {
  if (property.enum) {
    return FieldType.ENUM
  }
  
  switch (property.type) {
    case 'string':
      if (property.format === 'date' || property.format === 'date-time') {
        return FieldType.DATE
      }
      if (property.format === 'email') {
        return FieldType.EMAIL
      }
      if (property.format === 'uri' || property.format === 'url') {
        return FieldType.URL
      }
      return FieldType.STRING
    case 'number':
      return FieldType.NUMBER
    case 'integer':
      return FieldType.INTEGER
    case 'boolean':
      return FieldType.BOOLEAN
    case 'array':
      return FieldType.ARRAY
    case 'object':
      return FieldType.OBJECT
    default:
      return FieldType.STRING
  }
}

/**
 * Extract validation rules from JSON Schema property
 */
export function extractValidationRules(property: JSONSchema7, required: boolean = false): ValidationRule[] {
  const rules: ValidationRule[] = []
  
  if (required) {
    rules.push({ type: 'required' })
  }
  
  if (property.minLength !== undefined) {
    rules.push({ type: 'minLength', value: property.minLength })
  }
  
  if (property.maxLength !== undefined) {
    rules.push({ type: 'maxLength', value: property.maxLength })
  }
  
  if (property.pattern) {
    rules.push({ type: 'pattern', value: property.pattern })
  }
  
  if (property.minimum !== undefined) {
    rules.push({ type: 'minimum', value: property.minimum })
  }
  
  if (property.maximum !== undefined) {
    rules.push({ type: 'maximum', value: property.maximum })
  }
  
  return rules
}

/**
 * Generate a human-readable label from a property key
 */
export function generateLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, str => str.toUpperCase())
    .replace(/_/g, ' ')
    .trim()
}

/**
 * Deep clone utility for form data
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') {
    return obj
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime()) as unknown as T
  }
  
  if (Array.isArray(obj)) {
    return obj.map(item => deepClone(item)) as unknown as T
  }
  
  const cloned = {} as T
  for (const key in obj) {
    if (Object.prototype.hasOwnProperty.call(obj, key)) {
      cloned[key] = deepClone(obj[key])
    }
  }
  
  return cloned
}

/**
 * Check if a value is empty (null, undefined, empty string, empty array, empty object)
 */
export function isEmpty(value: any): boolean {
  if (value === null || value === undefined) {
    return true
  }
  
  if (typeof value === 'string') {
    return value.trim() === ''
  }
  
  if (Array.isArray(value)) {
    return value.length === 0
  }
  
  if (typeof value === 'object') {
    return Object.keys(value).length === 0
  }
  
  return false
}

// Export schema recovery utilities
export * from './schemaRecovery'
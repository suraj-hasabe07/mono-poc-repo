import { useMemo } from 'react'
import { JSONSchema7 } from 'json-schema'
import {
  FieldType,
  FieldConfig,
  ValidationRule,
  ParsedSchema,
  UIHints,
  LayoutConfig
} from '../types'

/**
 * Hook for parsing JSON Schema into form configuration
 * Implements schema parsing logic to extract field configurations,
 * type inference, and validation rule extraction
 */
export const useSchemaParser = (schema: JSONSchema7) => {
  const parsedSchema = useMemo(() => {
    return parseSchema(schema)
  }, [schema])

  return parsedSchema
}

/**
 * Parse a JSON Schema into a structured form configuration
 */
function parseSchema(schema: JSONSchema7): ParsedSchema {
  const fields: FieldConfig[] = []
  const uiLayout: LayoutConfig = {
    columns: 1,
    spacing: 'normal',
    grouping: 'none'
  }

  // Handle root object properties
  if (schema.type === 'object' && schema.properties) {
    const requiredFields = schema.required || []
    
    Object.entries(schema.properties).forEach(([key, property]) => {
      if (typeof property === 'boolean') return // Skip boolean schemas
      
      const fieldConfig = parseProperty(key, property, requiredFields.includes(key))
      if (fieldConfig) {
        fields.push(fieldConfig)
      }
    })
  }

  return {
    fields,
    validationSchema: schema,
    uiLayout
  }
}

/**
 * Parse a single property into a field configuration
 */
function parseProperty(key: string, property: JSONSchema7, required: boolean): FieldConfig | null {
  const fieldType = inferFieldType(property)
  const validationRules = extractValidationRules(property)
  const uiHints = extractUIHints(property)
  
  // Generate label from key if not provided
  const label = property.title || formatLabel(key)
  const description = property.description

  const fieldConfig: FieldConfig = {
    type: fieldType,
    key,
    label,
    description,
    required,
    validationRules,
    uiHints,
  }

  // Add enum options if this is an enum field
  if (fieldType === FieldType.ENUM && property.enum) {
    fieldConfig.enumOptions = property.enum
  }

  // Handle nested objects and arrays
  if (fieldType === FieldType.OBJECT && property.properties) {
    const requiredFields = property.required || []
    const children: FieldConfig[] = []
    
    Object.entries(property.properties).forEach(([childKey, childProperty]) => {
      if (typeof childProperty === 'boolean') return
      
      const childConfig = parseProperty(childKey, childProperty, requiredFields.includes(childKey))
      if (childConfig) {
        children.push(childConfig)
      }
    })
    
    fieldConfig.children = children
  } else if (fieldType === FieldType.ARRAY && property.items) {
    // Handle array items
    if (typeof property.items === 'object' && !Array.isArray(property.items)) {
      const itemConfig = parseProperty(`${key}_item`, property.items, false)
      if (itemConfig) {
        fieldConfig.children = [itemConfig]
      }
    }
  }

  return fieldConfig
}

/**
 * Infer field type from JSON Schema property
 */
function inferFieldType(property: JSONSchema7): FieldType {
  // Handle enum first
  if (property.enum && property.enum.length > 0) {
    return FieldType.ENUM
  }

  // Handle type-based inference
  switch (property.type) {
    case 'string':
      // Check for format-specific types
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
      // Fallback to string for unknown types
      return FieldType.STRING
  }
}

/**
 * Extract validation rules from JSON Schema property
 */
function extractValidationRules(property: JSONSchema7): ValidationRule[] {
  const rules: ValidationRule[] = []

  // String validation rules
  if (property.type === 'string') {
    if (typeof property.minLength === 'number') {
      rules.push({
        type: 'minLength',
        value: property.minLength,
        message: `Minimum length is ${property.minLength} characters`
      })
    }

    if (typeof property.maxLength === 'number') {
      rules.push({
        type: 'maxLength',
        value: property.maxLength,
        message: `Maximum length is ${property.maxLength} characters`
      })
    }

    if (property.pattern) {
      rules.push({
        type: 'pattern',
        value: property.pattern,
        message: 'Value does not match required pattern'
      })
    }
  }

  // Number validation rules
  if (property.type === 'number' || property.type === 'integer') {
    if (typeof property.minimum === 'number') {
      rules.push({
        type: 'minimum',
        value: property.minimum,
        message: `Minimum value is ${property.minimum}`
      })
    }

    if (typeof property.maximum === 'number') {
      rules.push({
        type: 'maximum',
        value: property.maximum,
        message: `Maximum value is ${property.maximum}`
      })
    }
  }

  return rules
}

/**
 * Extract UI hints from JSON Schema property
 */
function extractUIHints(property: JSONSchema7): UIHints {
  const hints: UIHints = {}

  // Extract common UI hints from schema extensions
  const schemaWithHints = property as JSONSchema7 & {
    'ui:placeholder'?: string
    'ui:description'?: string
    'ui:disabled'?: boolean
    'ui:readonly'?: boolean
    'ui:className'?: string
  }

  if (schemaWithHints['ui:placeholder']) {
    hints.placeholder = schemaWithHints['ui:placeholder']
  }

  if (schemaWithHints['ui:description']) {
    hints.description = schemaWithHints['ui:description']
  }

  if (schemaWithHints['ui:disabled']) {
    hints.disabled = schemaWithHints['ui:disabled']
  }

  if (schemaWithHints['ui:readonly']) {
    hints.readonly = schemaWithHints['ui:readonly']
  }

  if (schemaWithHints['ui:className']) {
    hints.className = schemaWithHints['ui:className']
  }

  return hints
}

/**
 * Format a property key into a human-readable label
 */
function formatLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1') // Add space before capital letters
    .replace(/[_-]/g, ' ') // Replace underscores and hyphens with spaces
    .replace(/\b\w/g, l => l.toUpperCase()) // Capitalize first letter of each word
    .trim()
}
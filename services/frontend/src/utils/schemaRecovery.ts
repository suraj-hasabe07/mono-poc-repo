import { JSONSchema7 } from 'json-schema'
import { FieldType, FieldConfig, ValidationRule, UIHints } from '../types'

/**
 * Schema recovery utilities for handling unsupported features and errors
 * Implements graceful degradation for unsupported schema features
 * Requirements: 2.1, 2.3
 */

export interface SchemaRecoveryOptions {
  fallbackToString?: boolean
  preserveValidation?: boolean
  skipUnsupported?: boolean
  logWarnings?: boolean
}

/**
 * Recover from schema parsing errors by creating a simplified, compatible schema
 */
export function recoverSchema(
  originalSchema: JSONSchema7,
  options: SchemaRecoveryOptions = {}
): JSONSchema7 {
  const {
    fallbackToString = true,
    preserveValidation = true,
    skipUnsupported = true,
    logWarnings = true
  } = options

  try {
    const recoveredSchema = { ...originalSchema }

    // Remove unsupported keywords
    const unsupportedKeywords = [
      'allOf', 'anyOf', 'oneOf', 'not', 'if', 'then', 'else',
      'dependencies', 'patternProperties', 'additionalItems'
    ]

    unsupportedKeywords.forEach(keyword => {
      if (recoveredSchema[keyword as keyof JSONSchema7]) {
        if (logWarnings) {
          console.warn(`Removing unsupported schema keyword: ${keyword}`)
        }
        delete recoveredSchema[keyword as keyof JSONSchema7]
      }
    })

    // Recover properties
    if (recoveredSchema.properties && typeof recoveredSchema.properties === 'object') {
      recoveredSchema.properties = recoverProperties(
        recoveredSchema.properties,
        options
      )
    }

    // Recover array items
    if (recoveredSchema.items && typeof recoveredSchema.items === 'object' && !Array.isArray(recoveredSchema.items)) {
      recoveredSchema.items = recoverSchema(recoveredSchema.items, options)
    }

    // Ensure we have a valid type
    if (!recoveredSchema.type && fallbackToString) {
      recoveredSchema.type = 'string'
      if (logWarnings) {
        console.warn('No type specified, defaulting to string')
      }
    }

    return recoveredSchema

  } catch (error) {
    if (logWarnings) {
      console.error('Schema recovery failed:', error)
    }

    // Return minimal fallback schema
    return {
      type: 'object',
      properties: {
        fallback: {
          type: 'string',
          title: 'Fallback Field',
          description: 'Original schema could not be processed'
        }
      }
    }
  }
}

/**
 * Recover properties object by processing each property
 */
function recoverProperties(
  properties: Record<string, JSONSchema7 | boolean>,
  options: SchemaRecoveryOptions
): Record<string, JSONSchema7 | boolean> {
  const recovered: Record<string, JSONSchema7 | boolean> = {}

  Object.entries(properties).forEach(([key, property]) => {
    if (typeof property === 'boolean') {
      // Convert boolean schemas to basic string schemas
      recovered[key] = {
        type: 'string',
        title: key,
        description: property ? 'Any value allowed' : 'No value allowed'
      }
      return
    }

    try {
      recovered[key] = recoverSchema(property, options)
    } catch (error) {
      if (options.logWarnings) {
        console.warn(`Failed to recover property ${key}:`, error)
      }

      if (options.skipUnsupported) {
        // Skip this property
        return
      }

      // Create fallback property
      recovered[key] = {
        type: 'string',
        title: key,
        description: 'Property could not be processed'
      }
    }
  })

  return recovered
}

/**
 * Create a fallback field configuration for failed schema parsing
 */
export function createFallbackFieldConfig(
  key: string,
  originalProperty?: JSONSchema7,
  required = false
): FieldConfig {
  const label = originalProperty?.title || formatLabel(key)
  const description = originalProperty?.description || 'Field could not be processed from schema'

  return {
    type: FieldType.STRING,
    key,
    label,
    description,
    required,
    validationRules: extractSafeValidationRules(originalProperty),
    uiHints: extractSafeUIHints(originalProperty),
    children: undefined
  }
}

/**
 * Extract validation rules that are safe to use even with corrupted schemas
 */
function extractSafeValidationRules(property?: JSONSchema7): ValidationRule[] {
  if (!property) return []

  const rules: ValidationRule[] = []

  try {
    // Only extract basic, safe validation rules
    if (typeof property.minLength === 'number' && property.minLength >= 0) {
      rules.push({
        type: 'minLength',
        value: property.minLength,
        message: `Minimum length is ${property.minLength} characters`
      })
    }

    if (typeof property.maxLength === 'number' && property.maxLength > 0) {
      rules.push({
        type: 'maxLength',
        value: property.maxLength,
        message: `Maximum length is ${property.maxLength} characters`
      })
    }

    // Only add pattern if it's a valid regex
    if (typeof property.pattern === 'string') {
      try {
        new RegExp(property.pattern)
        rules.push({
          type: 'pattern',
          value: property.pattern,
          message: 'Value does not match required pattern'
        })
      } catch {
        // Skip invalid regex patterns
      }
    }
  } catch (error) {
    // If any validation rule extraction fails, return empty array
    console.warn('Failed to extract validation rules:', error)
  }

  return rules
}

/**
 * Extract UI hints that are safe to use
 */
function extractSafeUIHints(property?: JSONSchema7): UIHints {
  if (!property) return {}

  const hints: UIHints = {}

  try {
    const schemaWithHints = property as JSONSchema7 & {
      'ui:placeholder'?: string
      'ui:description'?: string
      'ui:disabled'?: boolean
      'ui:readonly'?: boolean
      'ui:className'?: string
    }

    if (typeof schemaWithHints['ui:placeholder'] === 'string') {
      hints.placeholder = schemaWithHints['ui:placeholder']
    }

    if (typeof schemaWithHints['ui:description'] === 'string') {
      hints.description = schemaWithHints['ui:description']
    }

    if (typeof schemaWithHints['ui:disabled'] === 'boolean') {
      hints.disabled = schemaWithHints['ui:disabled']
    }

    if (typeof schemaWithHints['ui:readonly'] === 'boolean') {
      hints.readonly = schemaWithHints['ui:readonly']
    }

    if (typeof schemaWithHints['ui:className'] === 'string') {
      hints.className = schemaWithHints['ui:className']
    }
  } catch (error) {
    // If UI hint extraction fails, return empty object
    console.warn('Failed to extract UI hints:', error)
  }

  return hints
}

/**
 * Format a property key into a human-readable label
 */
function formatLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase())
    .trim()
}

/**
 * Validate that a schema is safe to process
 */
export function isSchemaProcessable(schema: JSONSchema7): boolean {
  try {
    // Check for basic structure
    if (!schema || typeof schema !== 'object') {
      return false
    }

    // Check for circular references (basic check)
    const jsonString = JSON.stringify(schema)
    if (!jsonString) {
      return false
    }

    // Check for extremely deep nesting
    const depth = getSchemaDepth(schema)
    if (depth > 10) {
      console.warn('Schema depth exceeds safe limit:', depth)
      return false
    }

    return true
  } catch (error) {
    console.error('Schema processability check failed:', error)
    return false
  }
}

/**
 * Calculate the depth of a schema for safety checks
 */
function getSchemaDepth(schema: JSONSchema7, currentDepth = 0): number {
  if (currentDepth > 20) {
    // Prevent infinite recursion
    return currentDepth
  }

  let maxDepth = currentDepth

  // Check properties
  if (schema.properties && typeof schema.properties === 'object') {
    Object.values(schema.properties).forEach(property => {
      if (typeof property === 'object') {
        const propertyDepth = getSchemaDepth(property, currentDepth + 1)
        maxDepth = Math.max(maxDepth, propertyDepth)
      }
    })
  }

  // Check items
  if (schema.items && typeof schema.items === 'object' && !Array.isArray(schema.items)) {
    const itemsDepth = getSchemaDepth(schema.items, currentDepth + 1)
    maxDepth = Math.max(maxDepth, itemsDepth)
  }

  return maxDepth
}

/**
 * Create a minimal working schema from any input
 */
export function createMinimalSchema(originalSchema?: any): JSONSchema7 {
  return {
    type: 'object',
    title: 'Form',
    properties: {
      fallback: {
        type: 'string',
        title: 'Input',
        description: originalSchema ? 'Original schema could not be processed' : 'No schema provided'
      }
    },
    required: []
  }
}
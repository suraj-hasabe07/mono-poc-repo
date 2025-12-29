import { useCallback, useState } from 'react'
import { JSONSchema7 } from 'json-schema'
import {
  SchemaError,
  RenderError,
  ValidationError,
  RecoveryAction,
  UserFeedback,
  FieldType
} from '../types'

interface ErrorHandlerState {
  schemaErrors: SchemaError[]
  renderErrors: RenderError[]
  validationErrors: ValidationError[]
  userFeedback: UserFeedback[]
}

/**
 * Hook for comprehensive error handling across schema, validation, and rendering
 * Provides error recovery strategies and user feedback mechanisms
 * Requirements: 2.1, 2.3
 */
export const useErrorHandler = () => {
  const [errorState, setErrorState] = useState<ErrorHandlerState>({
    schemaErrors: [],
    renderErrors: [],
    validationErrors: [],
    userFeedback: []
  })

  /**
   * Handle schema parsing errors with graceful degradation
   */
  const handleSchemaError = useCallback((error: Error, schema?: JSONSchema7): RecoveryAction => {
    const schemaError: SchemaError = {
      ...error,
      type: 'schema',
      name: error.name,
      message: error.message
    }

    // Add to error state
    setErrorState(prev => ({
      ...prev,
      schemaErrors: [...prev.schemaErrors, schemaError],
      userFeedback: [...prev.userFeedback, {
        message: 'Schema parsing failed. Using fallback configuration.',
        severity: 'warning'
      }]
    }))

    // Determine recovery action based on error type
    if (error.message.includes('circular')) {
      return {
        type: 'fallback',
        component: undefined // Will use default fallback
      }
    }

    if (error.message.includes('unsupported')) {
      return {
        type: 'skip'
      }
    }

    // Default to retry for other errors
    return {
      type: 'retry'
    }
  }, [])

  /**
   * Handle field rendering errors with fallback components
   */
  const handleRenderError = useCallback((error: RenderError): RecoveryAction => {
    // Add to error state
    setErrorState(prev => ({
      ...prev,
      renderErrors: [...prev.renderErrors, error],
      userFeedback: [...prev.userFeedback, {
        message: `Field "${error.fieldKey}" failed to render. Using fallback input.`,
        severity: 'warning',
        field: error.fieldKey
      }]
    }))

    // Always use fallback for render errors
    return {
      type: 'fallback'
    }
  }, [])

  /**
   * Handle validation errors with user-friendly messages
   */
  const handleValidationError = useCallback((error: ValidationError): UserFeedback => {
    // Add to error state
    setErrorState(prev => ({
      ...prev,
      validationErrors: [...prev.validationErrors, error]
    }))

    // Generate user-friendly feedback
    const feedback: UserFeedback = {
      message: generateUserFriendlyMessage(error),
      severity: 'error',
      field: error.field
    }

    setErrorState(prev => ({
      ...prev,
      userFeedback: [...prev.userFeedback, feedback]
    }))

    return feedback
  }, [])

  /**
   * Clear errors for a specific field
   */
  const clearFieldErrors = useCallback((fieldKey: string) => {
    setErrorState(prev => ({
      ...prev,
      renderErrors: prev.renderErrors.filter(error => error.fieldKey !== fieldKey),
      validationErrors: prev.validationErrors.filter(error => error.field !== fieldKey),
      userFeedback: prev.userFeedback.filter(feedback => feedback.field !== fieldKey)
    }))
  }, [])

  /**
   * Clear all errors
   */
  const clearAllErrors = useCallback(() => {
    setErrorState({
      schemaErrors: [],
      renderErrors: [],
      validationErrors: [],
      userFeedback: []
    })
  }, [])

  /**
   * Get errors for a specific field
   */
  const getFieldErrors = useCallback((fieldKey: string) => {
    return {
      renderErrors: errorState.renderErrors.filter(error => error.fieldKey === fieldKey),
      validationErrors: errorState.validationErrors.filter(error => error.field === fieldKey),
      userFeedback: errorState.userFeedback.filter(feedback => feedback.field === fieldKey)
    }
  }, [errorState])

  /**
   * Check if a field has any errors
   */
  const hasFieldErrors = useCallback((fieldKey: string) => {
    const fieldErrors = getFieldErrors(fieldKey)
    return fieldErrors.renderErrors.length > 0 || 
           fieldErrors.validationErrors.length > 0 ||
           fieldErrors.userFeedback.some(f => f.severity === 'error')
  }, [getFieldErrors])

  return {
    errorState,
    handleSchemaError,
    handleRenderError,
    handleValidationError,
    clearFieldErrors,
    clearAllErrors,
    getFieldErrors,
    hasFieldErrors
  }
}

/**
 * Generate user-friendly error messages from validation errors
 */
function generateUserFriendlyMessage(error: ValidationError): string {
  const fieldName = error.field.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())

  switch (error.code) {
    case 'REQUIRED':
      return `${fieldName} is required`
    
    case 'MIN_LENGTH':
      return `${fieldName} is too short`
    
    case 'MAX_LENGTH':
      return `${fieldName} is too long`
    
    case 'PATTERN':
      return `${fieldName} format is invalid`
    
    case 'MINIMUM':
      return `${fieldName} value is too small`
    
    case 'MAXIMUM':
      return `${fieldName} value is too large`
    
    case 'EMAIL_FORMAT':
      return `Please enter a valid email address`
    
    case 'URL_FORMAT':
      return `Please enter a valid URL`
    
    case 'DATE_FORMAT':
      return `Please enter a valid date`
    
    case 'TYPE':
      return `${fieldName} has an invalid type`
    
    case 'ENUM':
      return `${fieldName} must be one of the allowed values`
    
    default:
      return error.message || `${fieldName} is invalid`
  }
}

/**
 * Hook for schema validation with error handling
 */
export const useSchemaValidator = () => {
  const { handleSchemaError } = useErrorHandler()

  /**
   * Validate a JSON Schema and handle errors gracefully
   */
  const validateSchema = useCallback((schema: JSONSchema7): {
    isValid: boolean
    errors: SchemaError[]
    recoveryAction?: RecoveryAction
  } => {
    const errors: SchemaError[] = []
    let recoveryAction: RecoveryAction | undefined

    try {
      // Basic schema validation
      if (!schema || typeof schema !== 'object') {
        throw new Error('Invalid schema: must be an object')
      }

      // Check for circular references
      if (hasCircularReferences(schema)) {
        throw new Error('Schema contains circular references')
      }

      // Check for unsupported features
      const unsupportedFeatures = checkUnsupportedFeatures(schema)
      if (unsupportedFeatures.length > 0) {
        throw new Error(`Unsupported schema features: ${unsupportedFeatures.join(', ')}`)
      }

      return { isValid: true, errors: [] }

    } catch (error) {
      const schemaError = error as Error
      recoveryAction = handleSchemaError(schemaError, schema)
      
      errors.push({
        ...schemaError,
        type: 'schema',
        name: schemaError.name,
        message: schemaError.message
      })

      return { isValid: false, errors, recoveryAction }
    }
  }, [handleSchemaError])

  return { validateSchema }
}

/**
 * Check for circular references in schema
 */
function hasCircularReferences(schema: JSONSchema7, visited = new Set<any>()): boolean {
  if (visited.has(schema)) {
    return true
  }

  visited.add(schema)

  // Check properties
  if (schema.properties && typeof schema.properties === 'object') {
    for (const property of Object.values(schema.properties)) {
      if (typeof property === 'object' && hasCircularReferences(property, new Set(visited))) {
        return true
      }
    }
  }

  // Check items
  if (schema.items && typeof schema.items === 'object' && !Array.isArray(schema.items)) {
    if (hasCircularReferences(schema.items, new Set(visited))) {
      return true
    }
  }

  // Check additional properties
  if (schema.additionalProperties && typeof schema.additionalProperties === 'object') {
    if (hasCircularReferences(schema.additionalProperties, new Set(visited))) {
      return true
    }
  }

  return false
}

/**
 * Check for unsupported schema features
 */
function checkUnsupportedFeatures(schema: JSONSchema7): string[] {
  const unsupported: string[] = []

  // Check for unsupported keywords
  if (schema.allOf) unsupported.push('allOf')
  if (schema.anyOf) unsupported.push('anyOf')
  if (schema.oneOf) unsupported.push('oneOf')
  if (schema.not) unsupported.push('not')
  if (schema.if) unsupported.push('if/then/else')
  if (schema.dependencies) unsupported.push('dependencies')
  if (schema.patternProperties) unsupported.push('patternProperties')

  // Recursively check nested schemas
  if (schema.properties && typeof schema.properties === 'object') {
    Object.values(schema.properties).forEach(property => {
      if (typeof property === 'object') {
        unsupported.push(...checkUnsupportedFeatures(property))
      }
    })
  }

  if (schema.items && typeof schema.items === 'object' && !Array.isArray(schema.items)) {
    unsupported.push(...checkUnsupportedFeatures(schema.items))
  }

  return [...new Set(unsupported)] // Remove duplicates
}
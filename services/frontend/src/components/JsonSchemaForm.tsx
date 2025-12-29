import React, { useCallback, useMemo, useEffect } from 'react'
import { JSONSchema7 } from 'json-schema'
import { JsonSchemaFormProps, FieldConfig, FieldType } from '../types'
import { useSchemaParser } from '../hooks/useSchemaParser'
import { useValidationEngine } from '../hooks/useValidationEngine'
import { useDataManager } from '../hooks/useDataManager'
import { useErrorHandler, useSchemaValidator } from '../hooks/useErrorHandler'
import { ErrorBoundary, FieldErrorBoundary } from './ErrorBoundary'
import { FallbackFieldRenderer } from './FallbackFieldRenderer'
import { recoverSchema, isSchemaProcessable, createMinimalSchema } from '../utils/schemaRecovery'
import {
  StringFieldRenderer,
  NumberFieldRenderer,
  BooleanFieldRenderer,
  EnumFieldRenderer,
  ArrayFieldRenderer,
  ObjectFieldRenderer
} from './index'

/**
 * JsonSchemaForm - Main component that renders forms dynamically based on JSON Schema
 * Integrates schema parser, field renderers, and validation
 * Implements form submission handling and required field marking
 * Supports dynamic schema updates with data preservation
 * Requirements: 1.1, 1.5, 2.2, 2.3, 5.1, 5.2, 5.3, 5.4, 5.5
 */
export const JsonSchemaForm: React.FC<JsonSchemaFormProps> = ({
  schema,
  initialData = {},
  onDataChange,
  onSubmit,
  className = ''
}) => {
  // Initialize error handling
  const { handleSchemaError, handleRenderError, errorState } = useErrorHandler()
  const { validateSchema } = useSchemaValidator()

  // Validate and recover schema if needed
  const processedSchema = useMemo(() => {
    if (!isSchemaProcessable(schema)) {
      console.warn('Schema is not processable, using minimal fallback')
      return createMinimalSchema(schema)
    }

    const validation = validateSchema(schema)
    if (!validation.isValid) {
      console.warn('Schema validation failed, attempting recovery')
      try {
        return recoverSchema(schema, {
          fallbackToString: true,
          preserveValidation: true,
          skipUnsupported: true,
          logWarnings: true
        })
      } catch (error) {
        console.error('Schema recovery failed, using minimal schema')
        return createMinimalSchema(schema)
      }
    }

    return schema
  }, [schema, validateSchema])

  // Parse the schema into field configurations
  const parsedSchema = useSchemaParser(processedSchema)
  
  // Initialize validation engine
  const validationEngine = useValidationEngine()
  
  // Initialize data manager with schema and callbacks
  const dataManager = useDataManager({
    initialData,
    onDataChange,
    schema: processedSchema
  })

  /**
   * Handle schema updates by preserving compatible data and re-rendering form
   * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
   */
  useEffect(() => {
    // When schema changes, update the data manager to handle field lifecycle
    dataManager.handleSchemaUpdate(schema, parsedSchema)
  }, [schema, parsedSchema])

  /**
   * Handle form submission
   */
  const handleSubmit = useCallback((event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    
    // Validate entire form before submission
    const validationResult = validationEngine.validateObject(dataManager.formState.data, schema)
    
    if (validationResult.isValid) {
      // Form is valid, call onSubmit if provided
      if (onSubmit) {
        onSubmit(dataManager.formState.data)
      }
    } else {
      // Form has validation errors, update field errors
      validationResult.errors.forEach(error => {
        dataManager.updateFieldError(error.field, error.message)
      })
    }
  }, [dataManager, validationEngine, schema, onSubmit])

  /**
   * Handle field value changes with real-time validation
   */
  const handleFieldChange = useCallback((fieldKey: string, value: any, fieldConfig: FieldConfig) => {
    // Update field value
    dataManager.updateField(fieldKey, value)
    
    // Perform real-time validation with debouncing
    if (validationEngine.validateFieldDebounced) {
      validationEngine.validateFieldDebounced(
        fieldKey,
        value,
        fieldConfig.validationRules,
        (result) => {
          if (result.errors.length > 0) {
            dataManager.updateFieldError(fieldKey, result.errors[0].message)
          } else {
            dataManager.updateFieldError(fieldKey, undefined)
          }
        }
      )
    }
  }, [dataManager, validationEngine])

  /**
   * Handle field blur events
   */
  const handleFieldBlur = useCallback((fieldKey: string) => {
    dataManager.setFieldTouched(fieldKey, true)
  }, [dataManager])

  /**
   * Render a single field based on its configuration with error boundary
   */
  const renderField = useCallback((fieldConfig: FieldConfig): React.ReactElement => {
    const fieldKey = fieldConfig.key
    const value = dataManager.getFieldValue(fieldKey)
    const error = dataManager.formState.errors[fieldKey]
    const required = fieldConfig.required

    const commonProps = {
      fieldConfig,
      value,
      onChange: (newValue: any) => handleFieldChange(fieldKey, newValue, fieldConfig),
      onBlur: () => handleFieldBlur(fieldKey),
      error,
      required
    }

    // Wrap field in error boundary for error recovery
    return (
      <FieldErrorBoundary
        key={fieldKey}
        fieldKey={fieldKey}
        onError={handleRenderError}
      >
        {(() => {
          // Render appropriate field component based on type
          switch (fieldConfig.type) {
            case FieldType.STRING:
            case FieldType.EMAIL:
            case FieldType.URL:
            case FieldType.DATE:
              return <StringFieldRenderer {...commonProps} />

            case FieldType.NUMBER:
            case FieldType.INTEGER:
              return <NumberFieldRenderer {...commonProps} />

            case FieldType.BOOLEAN:
              return <BooleanFieldRenderer {...commonProps} />

            case FieldType.ENUM:
              return <EnumFieldRenderer {...commonProps} />

            case FieldType.ARRAY:
              return <ArrayFieldRenderer {...commonProps} />

            case FieldType.OBJECT:
              return <ObjectFieldRenderer {...commonProps} />

            default:
              // Use fallback renderer for unknown types
              return <FallbackFieldRenderer {...commonProps} />
          }
        })()}
      </FieldErrorBoundary>
    )
  }, [dataManager, handleFieldChange, handleFieldBlur, handleRenderError])

  /**
   * Render all form fields
   */
  const renderFields = useMemo(() => {
    return parsedSchema.fields.map(fieldConfig => renderField(fieldConfig))
  }, [parsedSchema.fields, renderField])

  /**
   * Check if form has any validation errors
   */
  const hasErrors = useMemo(() => {
    return Object.keys(dataManager.formState.errors).some(key => dataManager.formState.errors[key])
  }, [dataManager.formState.errors])

  /**
   * Check if form is valid for submission
   */
  const isFormValid = useMemo(() => {
    // Check if all required fields have values
    const requiredFields = schema.required || []
    const hasAllRequiredFields = requiredFields.every(field => {
      const value = dataManager.getFieldValue(field)
      return value !== undefined && value !== null && value !== ''
    })
    
    return hasAllRequiredFields && !hasErrors
  }, [dataManager, hasErrors, schema.required])

  return (
    <ErrorBoundary
      onError={(error, errorInfo) => {
        console.error('Form rendering error:', error, errorInfo)
        handleSchemaError(error, processedSchema)
      }}
    >
      <form 
        onSubmit={handleSubmit}
        className={`json-schema-form ${className}`}
        noValidate
      >
        {/* Display schema errors if any */}
        {errorState.schemaErrors.length > 0 && (
          <div className="schema-errors" role="alert" aria-live="polite">
            <h4>Schema Processing Warnings:</h4>
            {errorState.schemaErrors.map((error, index) => (
              <div key={index} className="schema-error">
                {error.message}
              </div>
            ))}
          </div>
        )}

        <div className="form-fields">
          {renderFields}
        </div>
        
        {onSubmit && (
          <div className="form-actions">
            <button
              type="submit"
              disabled={!isFormValid}
              className={`submit-button ${!isFormValid ? 'disabled' : ''}`}
            >
              Submit
            </button>
            
            <button
              type="button"
              onClick={dataManager.resetForm}
              className="reset-button"
            >
              Reset
            </button>
          </div>
        )}
        
        {hasErrors && (
          <div className="form-errors" role="alert" aria-live="polite">
            <p>Please correct the errors above before submitting.</p>
          </div>
        )}

        {/* Display user feedback */}
        {errorState.userFeedback.length > 0 && (
          <div className="user-feedback" role="status" aria-live="polite">
            {errorState.userFeedback.map((feedback, index) => (
              <div key={index} className={`feedback-message ${feedback.severity}`}>
                {feedback.message}
              </div>
            ))}
          </div>
        )}
      </form>
    </ErrorBoundary>
  )
}
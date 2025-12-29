import React, { useState, useCallback, useMemo } from 'react'
import { FieldRendererProps, FieldConfig, FieldType } from '../types'
import { useValidationEngine } from '../hooks/useValidationEngine'
import { StringFieldRenderer } from './StringFieldRenderer'
import { NumberFieldRenderer } from './NumberFieldRenderer'
import { BooleanFieldRenderer } from './BooleanFieldRenderer'
import { EnumFieldRenderer } from './EnumFieldRenderer'

/**
 * ObjectFieldRenderer - Functional component for nested object field rendering
 * Implements nested object field rendering with visual hierarchy and grouping
 * Requirements: 1.4, 4.2, 6.3
 */
export const ObjectFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const validationEngine = useValidationEngine()
  const [localError, setLocalError] = useState<string>('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  // Ensure value is always an object
  const objectValue = useMemo(() => {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return value
    }
    return {}
  }, [value])

  // Get nested field configurations
  const nestedFields = useMemo(() => {
    return fieldConfig.children || []
  }, [fieldConfig.children])

  // Validate object value
  const validateObject = useCallback((objValue: Record<string, any>): string => {
    if (required && Object.keys(objValue).length === 0) {
      return 'This object is required'
    }

    // Validate individual nested fields
    const errors: Record<string, string> = {}
    let hasErrors = false

    for (const nestedField of nestedFields) {
      const fieldValue = objValue[nestedField.key]
      
      // Check if required field is missing
      if (nestedField.required && (fieldValue === undefined || fieldValue === null || fieldValue === '')) {
        errors[nestedField.key] = `${nestedField.label} is required`
        hasErrors = true
        continue
      }

      // Validate field if it has a value
      if (fieldValue !== undefined && fieldValue !== null && fieldValue !== '') {
        const result = validationEngine.validateField(fieldValue, nestedField.validationRules)
        if (!result.isValid) {
          errors[nestedField.key] = result.errors[0]?.message || 'Invalid value'
          hasErrors = true
        }
      }
    }

    setFieldErrors(errors)
    
    if (hasErrors) {
      const errorCount = Object.keys(errors).length
      return `${errorCount} field${errorCount > 1 ? 's' : ''} ${errorCount > 1 ? 'have' : 'has'} errors`
    }

    return ''
  }, [nestedFields, required, validationEngine])

  // Handle nested field value change
  const handleNestedFieldChange = useCallback((fieldKey: string, fieldValue: any) => {
    const newObject = {
      ...objectValue,
      [fieldKey]: fieldValue
    }
    
    const validationError = validateObject(newObject)
    setLocalError(validationError)
    
    onChange(newObject)
  }, [objectValue, onChange, validateObject])

  // Handle nested field blur
  const handleNestedFieldBlur = useCallback((fieldKey: string) => {
    const validationError = validateObject(objectValue)
    setLocalError(validationError)
    
    if (onBlur) {
      onBlur()
    }
  }, [objectValue, validateObject, onBlur])

  // Use external error if provided, otherwise use local validation error
  const displayError = error || localError

  // Render nested field based on its type
  const renderNestedField = useCallback((nestedField: FieldConfig) => {
    const fieldValue = objectValue[nestedField.key]
    const fieldError = fieldErrors[nestedField.key]
    
    const commonProps = {
      fieldConfig: nestedField,
      value: fieldValue,
      onChange: (value: any) => handleNestedFieldChange(nestedField.key, value),
      onBlur: () => handleNestedFieldBlur(nestedField.key),
      error: fieldError,
      required: nestedField.required
    }

    switch (nestedField.type) {
      case FieldType.STRING:
      case FieldType.EMAIL:
      case FieldType.URL:
        return <StringFieldRenderer key={nestedField.key} {...commonProps} />
      
      case FieldType.NUMBER:
      case FieldType.INTEGER:
        return <NumberFieldRenderer key={nestedField.key} {...commonProps} />
      
      case FieldType.BOOLEAN:
        return <BooleanFieldRenderer key={nestedField.key} {...commonProps} />
      
      case FieldType.ENUM:
        return <EnumFieldRenderer key={nestedField.key} {...commonProps} />
      
      case FieldType.ARRAY:
        // Import ArrayFieldRenderer dynamically to avoid circular dependency
        const ArrayFieldRenderer = require('./ArrayFieldRenderer').ArrayFieldRenderer
        return <ArrayFieldRenderer key={nestedField.key} {...commonProps} />
      
      case FieldType.OBJECT:
        // Recursive rendering for nested objects
        return <ObjectFieldRenderer key={nestedField.key} {...commonProps} />
      
      default:
        // Fallback to string renderer for unknown types
        return <StringFieldRenderer key={nestedField.key} {...commonProps} />
    }
  }, [objectValue, fieldErrors, handleNestedFieldChange, handleNestedFieldBlur])

  // Group fields by visual hierarchy if needed
  const groupedFields = useMemo(() => {
    // For now, we'll render all fields in a single group
    // This can be extended to support field grouping based on UI hints
    return [{
      title: fieldConfig.label,
      fields: nestedFields
    }]
  }, [nestedFields, fieldConfig.label])

  return (
    <div className="field-container object-field">
      <fieldset 
        className="object-fieldset"
        aria-describedby={[
          fieldConfig.description ? `${fieldConfig.key}-description` : null,
          displayError ? `${fieldConfig.key}-error` : null
        ].filter(Boolean).join(' ') || undefined}
        aria-invalid={!!displayError}
      >
        <legend className="object-legend">
          {fieldConfig.label}
          {required && <span className="required-indicator" aria-label="required">*</span>}
        </legend>
        
        {fieldConfig.description && (
          <div className="field-description" id={`${fieldConfig.key}-description`}>
            {fieldConfig.description}
          </div>
        )}
        
        <div className="object-fields">
          {groupedFields.map((group, groupIndex) => (
            <div key={groupIndex} className="object-field-group">
              {group.fields.length > 0 && (
                <div 
                  className="nested-fields" 
                  role="group" 
                  aria-labelledby={`${fieldConfig.key}-group-${groupIndex}`}
                  aria-describedby={`${fieldConfig.key}-group-${groupIndex}-desc`}
                >
                  <div 
                    id={`${fieldConfig.key}-group-${groupIndex}-desc`} 
                    className="sr-only"
                  >
                    Group of {group.fields.length} field{group.fields.length !== 1 ? 's' : ''} for {fieldConfig.label}
                  </div>
                  {group.fields.map(renderNestedField)}
                </div>
              )}
            </div>
          ))}
          
          {nestedFields.length === 0 && (
            <div className="empty-object-message" role="status" aria-live="polite">
              No fields defined for this object
            </div>
          )}
        </div>
        
        {displayError && (
          <div 
            id={`${fieldConfig.key}-error`}
            className="field-error-message object-error"
            role="alert"
            aria-live="polite"
            aria-atomic="true"
          >
            {displayError}
          </div>
        )}
      </fieldset>
    </div>
  )
}
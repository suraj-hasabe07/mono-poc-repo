import React, { useState, useCallback } from 'react'
import { FieldRendererProps } from '../types'

/**
 * EnumFieldRenderer - Functional component for select dropdown controls
 * Handles enum options from schema
 * Requirements: 3.5
 */
export const EnumFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const [localError, setLocalError] = useState<string>('')

  // Validate field value
  const validateValue = useCallback((inputValue: any): string => {
    if (required && (inputValue === undefined || inputValue === null || inputValue === '')) {
      return 'This field is required'
    }

    // Check if value is in enum options
    if (inputValue !== undefined && inputValue !== null && inputValue !== '' && 
        fieldConfig.enumOptions && !fieldConfig.enumOptions.includes(inputValue)) {
      return 'Please select a valid option'
    }

    return ''
  }, [fieldConfig.enumOptions, required])

  const handleChange = useCallback((event: React.ChangeEvent<HTMLSelectElement>) => {
    const newValue = event.target.value
    
    // Convert empty string to undefined for optional fields
    const processedValue = newValue === '' ? undefined : newValue
    
    // Real-time validation
    const validationError = validateValue(processedValue)
    setLocalError(validationError)
    
    onChange(processedValue)
  }, [onChange, validateValue])

  const handleBlur = useCallback((event: React.FocusEvent<HTMLSelectElement>) => {
    const validationError = validateValue(event.target.value === '' ? undefined : event.target.value)
    setLocalError(validationError)
    
    if (onBlur) {
      onBlur()
    }
  }, [onBlur, validateValue])

  // Use external error if provided, otherwise use local validation error
  const displayError = error || localError

  // Convert value to string for select display, handle undefined/null
  const displayValue = value !== undefined && value !== null ? String(value) : ''

  // Get enum options, fallback to empty array if not provided
  const options = fieldConfig.enumOptions || []

  return (
    <div className="field-container">
      <label htmlFor={fieldConfig.key} className="field-label">
        {fieldConfig.label}
        {required && <span className="required-indicator" aria-label="required">*</span>}
      </label>
      
      {fieldConfig.description && (
        <div className="field-description" id={`${fieldConfig.key}-description`}>
          {fieldConfig.description}
        </div>
      )}
      
      <select
        id={fieldConfig.key}
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        disabled={fieldConfig.uiHints.disabled}
        className={`field-select ${fieldConfig.uiHints.className || ''} ${displayError ? 'field-error' : ''}`}
        aria-describedby={[
          fieldConfig.description ? `${fieldConfig.key}-description` : null,
          displayError ? `${fieldConfig.key}-error` : null
        ].filter(Boolean).join(' ') || undefined}
        aria-invalid={!!displayError}
        aria-required={required}
        onKeyDown={(e) => {
          // Enhanced keyboard navigation
          if (e.key === 'Escape') {
            e.currentTarget.blur()
          }
        }}
      >
        {/* Empty option for optional fields */}
        {!required && (
          <option value="">
            {fieldConfig.uiHints.placeholder || 'Select an option...'}
          </option>
        )}
        
        {/* Render enum options */}
        {options.map((option, index) => (
          <option key={index} value={String(option)}>
            {String(option)}
          </option>
        ))}
      </select>
      
      {displayError && (
        <div 
          id={`${fieldConfig.key}-error`}
          className="field-error-message"
          role="alert"
          aria-live="polite"
        >
          {displayError}
        </div>
      )}
    </div>
  )
}
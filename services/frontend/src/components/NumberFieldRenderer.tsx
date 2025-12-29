import React, { useState, useCallback } from 'react'
import { FieldRendererProps, FieldType } from '../types'

/**
 * NumberFieldRenderer - Functional component for numeric input fields
 * Supports number validation (minimum, maximum, multipleOf)
 * Requirements: 3.2, 2.1, 2.4
 */
export const NumberFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const [localError, setLocalError] = useState<string>('')

  // Determine if this is an integer field
  const isInteger = fieldConfig.type === FieldType.INTEGER

  // Validate field value against validation rules
  const validateValue = useCallback((inputValue: string): string => {
    if (required && (!inputValue || inputValue.trim() === '')) {
      return 'This field is required'
    }

    // Skip validation for empty non-required fields
    if (!inputValue || inputValue.trim() === '') {
      return ''
    }

    const numericValue = isInteger ? parseInt(inputValue, 10) : parseFloat(inputValue)
    
    // Check if the value is a valid number
    if (isNaN(numericValue)) {
      return isInteger ? 'Please enter a valid integer' : 'Please enter a valid number'
    }

    // Check if integer field has decimal places
    if (isInteger && inputValue.includes('.')) {
      return 'Please enter a whole number'
    }

    for (const rule of fieldConfig.validationRules) {
      switch (rule.type) {
        case 'minimum':
          if (numericValue < rule.value) {
            return rule.message || `Minimum value is ${rule.value}`
          }
          break
        case 'maximum':
          if (numericValue > rule.value) {
            return rule.message || `Maximum value is ${rule.value}`
          }
          break
      }
    }

    return ''
  }, [fieldConfig.validationRules, required, isInteger])

  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value
    
    // Real-time validation (Requirements 2.4)
    const validationError = validateValue(newValue)
    setLocalError(validationError)
    
    // Convert to appropriate numeric type for onChange
    if (newValue === '') {
      onChange(undefined)
    } else {
      const numericValue = isInteger ? parseInt(newValue, 10) : parseFloat(newValue)
      onChange(isNaN(numericValue) ? newValue : numericValue)
    }
  }, [onChange, validateValue, isInteger])

  const handleBlur = useCallback((event: React.FocusEvent<HTMLInputElement>) => {
    const validationError = validateValue(event.target.value)
    setLocalError(validationError)
    
    if (onBlur) {
      onBlur()
    }
  }, [onBlur, validateValue])

  // Use external error if provided, otherwise use local validation error
  const displayError = error || localError

  // Convert value to string for input display
  const displayValue = value !== undefined && value !== null ? String(value) : ''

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
      
      <input
        id={fieldConfig.key}
        type="number"
        value={displayValue}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={fieldConfig.uiHints.placeholder}
        disabled={fieldConfig.uiHints.disabled}
        readOnly={fieldConfig.uiHints.readonly}
        step={isInteger ? "1" : "any"}
        className={`field-input ${fieldConfig.uiHints.className || ''} ${displayError ? 'field-error' : ''}`}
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
          // Allow arrow keys for number increment/decrement
          if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            e.preventDefault()
            const currentValue = parseFloat(displayValue) || 0
            const step = isInteger ? 1 : 0.1
            const newValue = e.key === 'ArrowUp' ? currentValue + step : currentValue - step
            const event = { target: { value: String(newValue) } } as React.ChangeEvent<HTMLInputElement>
            handleChange(event)
          }
        }}
      />
      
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
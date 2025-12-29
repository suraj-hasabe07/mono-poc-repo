import React, { useState, useCallback } from 'react'
import { FieldRendererProps, ValidationRule } from '../types'

/**
 * StringFieldRenderer - Functional component for text input fields
 * Supports basic string validation (minLength, maxLength, pattern)
 * Requirements: 3.1, 2.1, 2.4
 */
export const StringFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const [localError, setLocalError] = useState<string>('')

  // Validate field value against validation rules
  const validateValue = useCallback((inputValue: string): string => {
    if (required && (!inputValue || inputValue.trim() === '')) {
      return 'This field is required'
    }

    // Check for email format validation based on field type
    if (fieldConfig.type === 'email' || (fieldConfig.key && fieldConfig.key.toLowerCase().includes('email'))) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (inputValue && !emailRegex.test(inputValue)) {
        return 'Invalid email format'
      }
    }

    for (const rule of fieldConfig.validationRules) {
      switch (rule.type) {
        case 'minLength':
          if (inputValue.length < rule.value) {
            return rule.message || `Minimum length is ${rule.value} characters`
          }
          break
        case 'maxLength':
          if (inputValue.length > rule.value) {
            return rule.message || `Maximum length is ${rule.value} characters`
          }
          break
        case 'pattern':
          const regex = new RegExp(rule.value)
          if (!regex.test(inputValue)) {
            return rule.message || 'Value does not match required pattern'
          }
          break
      }
    }

    return ''
  }, [fieldConfig.validationRules, fieldConfig.type, fieldConfig.key, required])

  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value
    
    // Real-time validation (Requirements 2.4)
    const validationError = validateValue(newValue)
    setLocalError(validationError)
    
    onChange(newValue)
  }, [onChange, validateValue])

  const handleBlur = useCallback((event: React.FocusEvent<HTMLInputElement>) => {
    const validationError = validateValue(event.target.value)
    setLocalError(validationError)
    
    if (onBlur) {
      onBlur()
    }
  }, [onBlur, validateValue])

  // Use external error if provided, otherwise use local validation error
  const displayError = error || localError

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
        type="text"
        value={value || ''}
        onChange={handleChange}
        onBlur={handleBlur}
        placeholder={fieldConfig.uiHints.placeholder}
        disabled={fieldConfig.uiHints.disabled}
        readOnly={fieldConfig.uiHints.readonly}
        className={`field-input ${fieldConfig.uiHints.className || ''} ${displayError ? 'field-error' : ''}`}
        aria-describedby={[
          fieldConfig.description ? `${fieldConfig.key}-description` : null,
          displayError ? `${fieldConfig.key}-error` : null
        ].filter(Boolean).join(' ') || undefined}
        aria-invalid={!!displayError}
        aria-required={required}
        autoComplete={fieldConfig.type === 'email' ? 'email' : 'off'}
        onKeyDown={(e) => {
          // Enhanced keyboard navigation
          if (e.key === 'Escape') {
            e.currentTarget.blur()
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
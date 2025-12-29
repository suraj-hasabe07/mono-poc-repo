import React, { useCallback } from 'react'
import { FieldRendererProps } from '../types'

/**
 * BooleanFieldRenderer - Functional component for checkbox/toggle controls
 * Requirements: 3.3
 */
export const BooleanFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.checked
    onChange(newValue)
  }, [onChange])

  const handleBlur = useCallback((event: React.FocusEvent<HTMLInputElement>) => {
    if (onBlur) {
      onBlur()
    }
  }, [onBlur])

  // Convert value to boolean, defaulting to false
  const booleanValue = Boolean(value)

  return (
    <div className="field-container">
      <div className="checkbox-container">
        <input
          id={fieldConfig.key}
          type="checkbox"
          checked={booleanValue}
          onChange={handleChange}
          onBlur={handleBlur}
          disabled={fieldConfig.uiHints.disabled}
          className={`field-checkbox ${fieldConfig.uiHints.className || ''} ${error ? 'field-error' : ''}`}
          aria-describedby={[
            fieldConfig.description ? `${fieldConfig.key}-description` : null,
            error ? `${fieldConfig.key}-error` : null
          ].filter(Boolean).join(' ') || undefined}
          aria-invalid={!!error}
          aria-required={required}
          onKeyDown={(e) => {
            // Enhanced keyboard navigation
            if (e.key === 'Escape') {
              e.currentTarget.blur()
            }
            // Space key to toggle (default behavior, but explicit for clarity)
            if (e.key === ' ') {
              e.preventDefault()
              const event = { target: { checked: !booleanValue } } as React.ChangeEvent<HTMLInputElement>
              handleChange(event)
            }
          }}
        />
        
        <label htmlFor={fieldConfig.key} className="checkbox-label">
          {fieldConfig.label}
          {required && <span className="required-indicator" aria-label="required">*</span>}
        </label>
      </div>
      
      {fieldConfig.description && (
        <div className="field-description" id={`${fieldConfig.key}-description`}>
          {fieldConfig.description}
        </div>
      )}
      
      {error && (
        <div 
          id={`${fieldConfig.key}-error`}
          className="field-error-message"
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      )}
    </div>
  )
}
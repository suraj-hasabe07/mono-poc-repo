import React, { useState, useCallback } from 'react'
import { FieldRendererProps, FieldType } from '../types'

/**
 * Fallback field renderer for when specific field renderers fail
 * Provides basic input functionality with graceful degradation
 * Requirements: 2.1, 2.3
 */
export const FallbackFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const [localValue, setLocalValue] = useState<string>(
    value !== undefined && value !== null ? String(value) : ''
  )

  /**
   * Handle input changes with type conversion
   */
  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const newValue = event.target.value
    setLocalValue(newValue)

    // Convert value based on expected field type
    let convertedValue: any = newValue

    try {
      switch (fieldConfig.type) {
        case FieldType.NUMBER:
        case FieldType.INTEGER:
          if (newValue === '') {
            convertedValue = undefined
          } else {
            const numValue = Number(newValue)
            if (!isNaN(numValue)) {
              convertedValue = fieldConfig.type === FieldType.INTEGER ? Math.floor(numValue) : numValue
            }
          }
          break

        case FieldType.BOOLEAN:
          convertedValue = newValue === 'true' || newValue === '1' || newValue.toLowerCase() === 'yes'
          break

        case FieldType.ARRAY:
          try {
            convertedValue = newValue ? newValue.split(',').map(item => item.trim()) : []
          } catch {
            convertedValue = [newValue]
          }
          break

        case FieldType.OBJECT:
          try {
            convertedValue = newValue ? JSON.parse(newValue) : {}
          } catch {
            convertedValue = { value: newValue }
          }
          break

        default:
          convertedValue = newValue
      }

      onChange(convertedValue)
    } catch (conversionError) {
      // If conversion fails, pass the string value
      onChange(newValue)
    }
  }, [fieldConfig.type, onChange])

  /**
   * Handle blur events
   */
  const handleBlur = useCallback(() => {
    if (onBlur) {
      onBlur()
    }
  }, [onBlur])

  /**
   * Render appropriate input based on field type
   */
  const renderInput = () => {
    const commonProps = {
      id: fieldConfig.key,
      value: localValue,
      onChange: handleChange,
      onBlur: handleBlur,
      className: `fallback-input ${error ? 'error' : ''} ${fieldConfig.uiHints.className || ''}`,
      placeholder: fieldConfig.uiHints.placeholder || `Enter ${fieldConfig.label.toLowerCase()}...`,
      disabled: fieldConfig.uiHints.disabled,
      readOnly: fieldConfig.uiHints.readonly,
      'aria-describedby': error ? `${fieldConfig.key}-error` : undefined,
      'aria-invalid': !!error,
      'aria-required': required
    }

    switch (fieldConfig.type) {
      case FieldType.BOOLEAN:
        return (
          <select {...commonProps}>
            <option value="">Select...</option>
            <option value="true">Yes</option>
            <option value="false">No</option>
          </select>
        )

      case FieldType.NUMBER:
        return (
          <input
            {...commonProps}
            type="number"
            step="any"
          />
        )

      case FieldType.INTEGER:
        return (
          <input
            {...commonProps}
            type="number"
            step="1"
          />
        )

      case FieldType.EMAIL:
        return (
          <input
            {...commonProps}
            type="email"
          />
        )

      case FieldType.URL:
        return (
          <input
            {...commonProps}
            type="url"
          />
        )

      case FieldType.DATE:
        return (
          <input
            {...commonProps}
            type="date"
          />
        )

      case FieldType.ARRAY:
        return (
          <textarea
            {...commonProps}
            rows={3}
            placeholder="Enter comma-separated values..."
          />
        )

      case FieldType.OBJECT:
        return (
          <textarea
            {...commonProps}
            rows={4}
            placeholder="Enter JSON object..."
          />
        )

      case FieldType.ENUM:
        return (
          <select {...commonProps}>
            <option value="">Select an option...</option>
            {fieldConfig.enumOptions?.map((option, index) => (
              <option key={index} value={String(option)}>
                {String(option)}
              </option>
            ))}
          </select>
        )

      default:
        return (
          <input
            {...commonProps}
            type="text"
          />
        )
    }
  }

  return (
    <div className="fallback-field-renderer">
      <div className="field-header">
        <label htmlFor={fieldConfig.key} className="field-label">
          {fieldConfig.label}
          {required && <span className="required-indicator" aria-label="required">*</span>}
        </label>
        
        <div className="fallback-notice" role="status" aria-live="polite">
          <span className="fallback-icon">⚠️</span>
          <span className="fallback-text">Using fallback renderer</span>
        </div>
      </div>

      {fieldConfig.description && (
        <p className="field-description" id={`${fieldConfig.key}-description`}>
          {fieldConfig.description}
        </p>
      )}

      <div className="field-input">
        {renderInput()}
      </div>

      {error && (
        <div
          id={`${fieldConfig.key}-error`}
          className="field-error"
          role="alert"
          aria-live="polite"
        >
          {error}
        </div>
      )}

      {fieldConfig.uiHints.description && (
        <div className="field-hint">
          {fieldConfig.uiHints.description}
        </div>
      )}
    </div>
  )
}

/**
 * Simple fallback renderer for completely broken fields
 */
export const MinimalFallbackRenderer: React.FC<{
  fieldKey: string
  label?: string
  value?: any
  onChange?: (value: any) => void
  error?: string
}> = ({ fieldKey, label, value, onChange, error }) => {
  const [localValue, setLocalValue] = useState<string>(
    value !== undefined && value !== null ? String(value) : ''
  )

  const handleChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.value
    setLocalValue(newValue)
    if (onChange) {
      onChange(newValue)
    }
  }, [onChange])

  return (
    <div className="minimal-fallback-renderer">
      <label htmlFor={fieldKey} className="minimal-label">
        {label || fieldKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
      </label>
      
      <div className="minimal-error-notice" role="alert">
        <span>⚠️ Field renderer failed. Basic input provided.</span>
      </div>
      
      <input
        id={fieldKey}
        type="text"
        value={localValue}
        onChange={handleChange}
        className={`minimal-input ${error ? 'error' : ''}`}
        placeholder="Enter value..."
        aria-invalid={!!error}
        aria-describedby={error ? `${fieldKey}-error` : undefined}
      />
      
      {error && (
        <div id={`${fieldKey}-error`} className="minimal-error" role="alert">
          {error}
        </div>
      )}
    </div>
  )
}
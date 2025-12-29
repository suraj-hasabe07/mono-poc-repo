import React, { useState, useCallback, useMemo } from 'react'
import { FieldRendererProps, FieldConfig, FieldType } from '../types'
import { useValidationEngine } from '../hooks/useValidationEngine'

/**
 * ArrayFieldRenderer - Functional component for array input fields
 * Implements dynamic array item management (add, remove, reorder)
 * Handles nested array validation
 * Requirements: 3.4, 4.2, 4.3
 */
export const ArrayFieldRenderer: React.FC<FieldRendererProps> = ({
  fieldConfig,
  value,
  onChange,
  onBlur,
  error,
  required
}) => {
  const validationEngine = useValidationEngine()
  const [localError, setLocalError] = useState<string>('')

  // Ensure value is always an array
  const arrayValue = useMemo(() => {
    if (Array.isArray(value)) return value
    if (value === null || value === undefined) return []
    return [value]
  }, [value])

  // Get item configuration from field config children
  const itemConfig = useMemo((): FieldConfig => {
    if (fieldConfig.children && fieldConfig.children.length > 0) {
      return fieldConfig.children[0]
    }
    
    // Default item configuration for primitive types
    return {
      type: FieldType.STRING,
      key: `${fieldConfig.key}_item`,
      label: 'Item',
      required: false,
      validationRules: [],
      uiHints: {}
    }
  }, [fieldConfig])

  // Validate array value
  const validateArray = useCallback((arrayVal: any[]): string => {
    if (required && arrayVal.length === 0) {
      return 'At least one item is required'
    }

    // Check array-specific validation rules
    for (const rule of fieldConfig.validationRules) {
      switch (rule.type) {
        case 'minLength':
          if (arrayVal.length < rule.value) {
            return rule.message || `Minimum ${rule.value} items required`
          }
          break
        case 'maxLength':
          if (arrayVal.length > rule.value) {
            return rule.message || `Maximum ${rule.value} items allowed`
          }
          break
      }
    }

    // Validate individual items
    for (let i = 0; i < arrayVal.length; i++) {
      const itemResult = validationEngine.validateField(arrayVal[i], itemConfig.validationRules)
      if (!itemResult.isValid) {
        return `Item ${i + 1}: ${itemResult.errors[0]?.message || 'Invalid value'}`
      }
    }

    return ''
  }, [fieldConfig.validationRules, itemConfig.validationRules, required, validationEngine])

  // Handle adding a new item
  const handleAddItem = useCallback(() => {
    const newItem = getDefaultValue(itemConfig.type)
    const newArray = [...arrayValue, newItem]
    
    const validationError = validateArray(newArray)
    setLocalError(validationError)
    
    onChange(newArray)
  }, [arrayValue, itemConfig.type, onChange, validateArray])

  // Handle removing an item
  const handleRemoveItem = useCallback((index: number) => {
    const newArray = arrayValue.filter((_, i) => i !== index)
    
    const validationError = validateArray(newArray)
    setLocalError(validationError)
    
    onChange(newArray)
  }, [arrayValue, onChange, validateArray])

  // Handle reordering items (move up)
  const handleMoveUp = useCallback((index: number) => {
    if (index === 0) return
    
    const newArray = [...arrayValue]
    const temp = newArray[index]
    newArray[index] = newArray[index - 1]
    newArray[index - 1] = temp
    
    onChange(newArray)
  }, [arrayValue, onChange])

  // Handle reordering items (move down)
  const handleMoveDown = useCallback((index: number) => {
    if (index === arrayValue.length - 1) return
    
    const newArray = [...arrayValue]
    const temp = newArray[index]
    newArray[index] = newArray[index + 1]
    newArray[index + 1] = temp
    
    onChange(newArray)
  }, [arrayValue, onChange])

  // Handle item value change
  const handleItemChange = useCallback((index: number, itemValue: any) => {
    const newArray = [...arrayValue]
    newArray[index] = itemValue
    
    const validationError = validateArray(newArray)
    setLocalError(validationError)
    
    onChange(newArray)
  }, [arrayValue, onChange, validateArray])

  // Handle blur event
  const handleBlur = useCallback(() => {
    const validationError = validateArray(arrayValue)
    setLocalError(validationError)
    
    if (onBlur) {
      onBlur()
    }
  }, [arrayValue, validateArray, onBlur])

  // Use external error if provided, otherwise use local validation error
  const displayError = error || localError

  // Render individual item based on its type
  const renderItem = useCallback((item: any, index: number) => {
    const itemKey = `${fieldConfig.key}[${index}]`
    const itemId = `${fieldConfig.key}-item-${index}`
    
    switch (itemConfig.type) {
      case FieldType.STRING:
      case FieldType.EMAIL:
      case FieldType.URL:
        return (
          <input
            key={itemKey}
            id={itemId}
            type={itemConfig.type === FieldType.EMAIL ? 'email' : itemConfig.type === FieldType.URL ? 'url' : 'text'}
            value={item || ''}
            onChange={(e) => handleItemChange(index, e.target.value)}
            onBlur={handleBlur}
            placeholder={itemConfig.uiHints.placeholder || `Item ${index + 1}`}
            className="array-item-input field-input"
            aria-label={`${itemConfig.label} ${index + 1} of ${arrayValue.length}`}
            aria-describedby={`${itemId}-position`}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.currentTarget.blur()
              }
            }}
          />
        )
      
      case FieldType.NUMBER:
      case FieldType.INTEGER:
        return (
          <input
            key={itemKey}
            id={itemId}
            type="number"
            value={item || ''}
            onChange={(e) => {
              const numValue = itemConfig.type === FieldType.INTEGER 
                ? parseInt(e.target.value, 10) 
                : parseFloat(e.target.value)
              handleItemChange(index, isNaN(numValue) ? '' : numValue)
            }}
            onBlur={handleBlur}
            placeholder={itemConfig.uiHints.placeholder || `Item ${index + 1}`}
            className="array-item-input field-input"
            aria-label={`${itemConfig.label} ${index + 1} of ${arrayValue.length}`}
            aria-describedby={`${itemId}-position`}
            step={itemConfig.type === FieldType.INTEGER ? "1" : "any"}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.currentTarget.blur()
              }
            }}
          />
        )
      
      case FieldType.BOOLEAN:
        return (
          <div key={itemKey} className="array-item-checkbox">
            <input
              id={itemId}
              type="checkbox"
              checked={Boolean(item)}
              onChange={(e) => handleItemChange(index, e.target.checked)}
              onBlur={handleBlur}
              className="field-checkbox"
              aria-label={`${itemConfig.label} ${index + 1} of ${arrayValue.length}`}
              aria-describedby={`${itemId}-position`}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.currentTarget.blur()
                }
              }}
            />
            <label htmlFor={itemId} className="checkbox-label">
              {itemConfig.label} {index + 1}
            </label>
          </div>
        )
      
      default:
        return (
          <input
            key={itemKey}
            id={itemId}
            type="text"
            value={String(item || '')}
            onChange={(e) => handleItemChange(index, e.target.value)}
            onBlur={handleBlur}
            placeholder={itemConfig.uiHints.placeholder || `Item ${index + 1}`}
            className="array-item-input field-input"
            aria-label={`${itemConfig.label} ${index + 1} of ${arrayValue.length}`}
            aria-describedby={`${itemId}-position`}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.currentTarget.blur()
              }
            }}
          />
        )
    }
  }, [fieldConfig.key, itemConfig, handleItemChange, handleBlur, arrayValue.length])

  return (
    <div className="field-container array-field" role="group" aria-labelledby={`${fieldConfig.key}-label`}>
      <label id={`${fieldConfig.key}-label`} className="field-label">
        {fieldConfig.label}
        {required && <span className="required-indicator" aria-label="required">*</span>}
      </label>
      
      {fieldConfig.description && (
        <div className="field-description" id={`${fieldConfig.key}-description`}>
          {fieldConfig.description}
        </div>
      )}
      
      <div 
        className="array-items" 
        role="list" 
        aria-label={`${fieldConfig.label} items`}
        aria-describedby={fieldConfig.description ? `${fieldConfig.key}-description` : undefined}
      >
        {arrayValue.length === 0 && (
          <div className="array-empty-message" role="status" aria-live="polite">
            No items added yet. Use the "Add {itemConfig.label}" button below to add items.
          </div>
        )}
        
        {arrayValue.map((item, index) => (
          <div 
            key={index} 
            className="array-item" 
            role="listitem"
            aria-label={`Item ${index + 1} of ${arrayValue.length}`}
          >
            <div className="array-item-content">
              <div 
                id={`${fieldConfig.key}-item-${index}-position`} 
                className="sr-only"
              >
                Position {index + 1} of {arrayValue.length} in {fieldConfig.label}
              </div>
              {renderItem(item, index)}
            </div>
            
            <div className="array-item-controls" role="toolbar" aria-label={`Controls for item ${index + 1}`}>
              <button
                type="button"
                onClick={() => handleMoveUp(index)}
                disabled={index === 0}
                className="array-control-btn move-up"
                aria-label={`Move item ${index + 1} up`}
                title="Move up"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    if (index > 0) handleMoveUp(index)
                  }
                }}
              >
                ↑
              </button>
              
              <button
                type="button"
                onClick={() => handleMoveDown(index)}
                disabled={index === arrayValue.length - 1}
                className="array-control-btn move-down"
                aria-label={`Move item ${index + 1} down`}
                title="Move down"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    if (index < arrayValue.length - 1) handleMoveDown(index)
                  }
                }}
              >
                ↓
              </button>
              
              <button
                type="button"
                onClick={() => handleRemoveItem(index)}
                className="array-control-btn remove"
                aria-label={`Remove item ${index + 1}`}
                title="Remove item"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleRemoveItem(index)
                  }
                }}
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
      
      <button
        type="button"
        onClick={handleAddItem}
        className="array-add-btn"
        aria-label={`Add new ${itemConfig.label.toLowerCase()}`}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            handleAddItem()
          }
        }}
      >
        + Add {itemConfig.label}
      </button>
      
      {displayError && (
        <div 
          id={`${fieldConfig.key}-error`}
          className="field-error-message"
          role="alert"
          aria-live="polite"
          aria-atomic="true"
        >
          {displayError}
        </div>
      )}
    </div>
  )
}

/**
 * Get default value for a field type
 */
function getDefaultValue(type: FieldType): any {
  switch (type) {
    case FieldType.STRING:
    case FieldType.EMAIL:
    case FieldType.URL:
      return ''
    case FieldType.NUMBER:
    case FieldType.INTEGER:
      return 0
    case FieldType.BOOLEAN:
      return false
    case FieldType.ARRAY:
      return []
    case FieldType.OBJECT:
      return {}
    default:
      return ''
  }
}
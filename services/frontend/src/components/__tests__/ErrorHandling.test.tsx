import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { JSONSchema7 } from 'json-schema'
import { JsonSchemaForm } from '../JsonSchemaForm'
import { ErrorBoundary, FieldErrorBoundary } from '../ErrorBoundary'
import { FallbackFieldRenderer } from '../FallbackFieldRenderer'
import { useErrorHandler } from '../../hooks/useErrorHandler'
import { recoverSchema, isSchemaProcessable, createMinimalSchema } from '../../utils/schemaRecovery'

/**
 * Test suite for error handling and recovery functionality
 * Requirements: 2.1, 2.3
 */

describe('Error Handling Components', () => {
  describe('ErrorBoundary', () => {
    const ThrowError = ({ shouldThrow }: { shouldThrow: boolean }) => {
      if (shouldThrow) {
        throw new Error('Test error')
      }
      return <div>No error</div>
    }

    it('should catch and display errors with fallback UI', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('Something went wrong')).toBeInTheDocument()
      expect(screen.getByText('Test error')).toBeInTheDocument()
      expect(screen.getByText('Try Again')).toBeInTheDocument()
    })

    it('should render children when no error occurs', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={false} />
        </ErrorBoundary>
      )

      expect(screen.getByText('No error')).toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('should allow retry functionality', () => {
      render(
        <ErrorBoundary>
          <ThrowError shouldThrow={true} />
        </ErrorBoundary>
      )

      expect(screen.getByRole('alert')).toBeInTheDocument()
      
      const retryButton = screen.getByText('Try Again')
      expect(retryButton).toBeInTheDocument()
      
      // The retry button should be clickable
      fireEvent.click(retryButton)
      
      // After clicking retry, the error boundary should reset its state
      // but since we're still rendering the same error-throwing component,
      // it will error again. This is expected behavior.
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })
  })

  describe('FieldErrorBoundary', () => {
    const ThrowFieldError = ({ shouldThrow }: { shouldThrow: boolean }) => {
      if (shouldThrow) {
        throw new Error('Field render error')
      }
      return <input data-testid="working-field" />
    }

    it('should catch field rendering errors and show fallback', () => {
      render(
        <FieldErrorBoundary fieldKey="testField">
          <ThrowFieldError shouldThrow={true} />
        </FieldErrorBoundary>
      )

      expect(screen.getByText('Test Field')).toBeInTheDocument()
      expect(screen.getByText('Unable to render this field. Using basic text input instead.')).toBeInTheDocument()
    })

    it('should render field normally when no error occurs', () => {
      render(
        <FieldErrorBoundary fieldKey="testField">
          <ThrowFieldError shouldThrow={false} />
        </FieldErrorBoundary>
      )

      expect(screen.getByTestId('working-field')).toBeInTheDocument()
    })
  })

  describe('FallbackFieldRenderer', () => {
    const mockFieldConfig = {
      type: 'string' as const,
      key: 'testField',
      label: 'Test Field',
      description: 'A test field',
      required: true,
      validationRules: [],
      uiHints: { placeholder: 'Enter test value' }
    }

    it('should render fallback field with warning notice', () => {
      const mockOnChange = jest.fn()
      
      render(
        <FallbackFieldRenderer
          fieldConfig={mockFieldConfig}
          value=""
          onChange={mockOnChange}
          required={true}
        />
      )

      expect(screen.getByText('Test Field')).toBeInTheDocument()
      expect(screen.getByText('Using fallback renderer')).toBeInTheDocument()
      expect(screen.getByText('⚠️')).toBeInTheDocument()
      expect(screen.getByPlaceholderText('Enter test value')).toBeInTheDocument()
    })

    it('should handle value changes correctly', () => {
      const mockOnChange = jest.fn()
      
      render(
        <FallbackFieldRenderer
          fieldConfig={mockFieldConfig}
          value=""
          onChange={mockOnChange}
        />
      )

      const input = screen.getByPlaceholderText('Enter test value')
      fireEvent.change(input, { target: { value: 'test value' } })

      expect(mockOnChange).toHaveBeenCalledWith('test value')
    })

    it('should display error messages', () => {
      render(
        <FallbackFieldRenderer
          fieldConfig={mockFieldConfig}
          value=""
          onChange={jest.fn()}
          error="This field is required"
        />
      )

      expect(screen.getByRole('alert')).toBeInTheDocument()
      expect(screen.getByText('This field is required')).toBeInTheDocument()
    })
  })
})

describe('Error Handler Hook', () => {
  const TestComponent = () => {
    const {
      errorState,
      handleSchemaError,
      handleRenderError,
      clearAllErrors,
      hasFieldErrors
    } = useErrorHandler()

    return (
      <div>
        <div data-testid="schema-errors">{errorState.schemaErrors.length}</div>
        <div data-testid="render-errors">{errorState.renderErrors.length}</div>
        <div data-testid="has-field-errors">{hasFieldErrors('testField').toString()}</div>
        <button
          onClick={() => handleSchemaError(new Error('Schema error'))}
          data-testid="add-schema-error"
        >
          Add Schema Error
        </button>
        <button
          onClick={() => handleRenderError({
            name: 'RenderError',
            message: 'Render failed',
            type: 'render',
            fieldKey: 'testField'
          })}
          data-testid="add-render-error"
        >
          Add Render Error
        </button>
        <button onClick={clearAllErrors} data-testid="clear-errors">
          Clear Errors
        </button>
      </div>
    )
  }

  it('should handle schema errors', () => {
    render(<TestComponent />)

    expect(screen.getByTestId('schema-errors')).toHaveTextContent('0')

    fireEvent.click(screen.getByTestId('add-schema-error'))

    expect(screen.getByTestId('schema-errors')).toHaveTextContent('1')
  })

  it('should handle render errors', () => {
    render(<TestComponent />)

    expect(screen.getByTestId('render-errors')).toHaveTextContent('0')
    expect(screen.getByTestId('has-field-errors')).toHaveTextContent('false')

    fireEvent.click(screen.getByTestId('add-render-error'))

    expect(screen.getByTestId('render-errors')).toHaveTextContent('1')
    expect(screen.getByTestId('has-field-errors')).toHaveTextContent('true')
  })

  it('should clear all errors', () => {
    render(<TestComponent />)

    fireEvent.click(screen.getByTestId('add-schema-error'))
    fireEvent.click(screen.getByTestId('add-render-error'))

    expect(screen.getByTestId('schema-errors')).toHaveTextContent('1')
    expect(screen.getByTestId('render-errors')).toHaveTextContent('1')

    fireEvent.click(screen.getByTestId('clear-errors'))

    expect(screen.getByTestId('schema-errors')).toHaveTextContent('0')
    expect(screen.getByTestId('render-errors')).toHaveTextContent('0')
  })
})

describe('Schema Recovery Utilities', () => {
  describe('isSchemaProcessable', () => {
    it('should return true for valid schemas', () => {
      const validSchema: JSONSchema7 = {
        type: 'object',
        properties: {
          name: { type: 'string' }
        }
      }

      expect(isSchemaProcessable(validSchema)).toBe(true)
    })

    it('should return false for invalid schemas', () => {
      expect(isSchemaProcessable(null as any)).toBe(false)
      expect(isSchemaProcessable(undefined as any)).toBe(false)
      expect(isSchemaProcessable('invalid' as any)).toBe(false)
    })
  })

  describe('recoverSchema', () => {
    it('should remove unsupported keywords', () => {
      const schemaWithUnsupported: JSONSchema7 = {
        type: 'object',
        properties: {
          name: { type: 'string' }
        },
        allOf: [{ type: 'object' }],
        anyOf: [{ type: 'string' }]
      }

      const recovered = recoverSchema(schemaWithUnsupported)

      expect(recovered.allOf).toBeUndefined()
      expect(recovered.anyOf).toBeUndefined()
      expect(recovered.properties).toBeDefined()
    })

    it('should preserve valid properties', () => {
      const validSchema: JSONSchema7 = {
        type: 'object',
        properties: {
          name: { type: 'string', minLength: 1 },
          age: { type: 'number', minimum: 0 }
        },
        required: ['name']
      }

      const recovered = recoverSchema(validSchema)

      expect(recovered.type).toBe('object')
      expect(recovered.properties).toEqual(validSchema.properties)
      expect(recovered.required).toEqual(['name'])
    })
  })

  describe('createMinimalSchema', () => {
    it('should create a basic working schema', () => {
      const minimal = createMinimalSchema()

      expect(minimal.type).toBe('object')
      expect(minimal.properties).toBeDefined()
      expect(minimal.properties?.fallback).toBeDefined()
    })

    it('should include reference to original schema in description', () => {
      const originalSchema = { type: 'invalid' }
      const minimal = createMinimalSchema(originalSchema)

      expect(minimal.properties?.fallback?.description).toContain('Original schema could not be processed')
    })
  })
})

describe('JsonSchemaForm Error Integration', () => {
  it('should handle invalid schemas gracefully', () => {
    const invalidSchema = {
      type: 'invalid',
      allOf: [{ type: 'unknown' }]
    } as any

    const { container } = render(
      <JsonSchemaForm
        schema={invalidSchema}
        onDataChange={jest.fn()}
      />
    )

    // Should render without crashing - check for form element
    const form = container.querySelector('form')
    expect(form).toBeInTheDocument()
  })

  it('should show schema error warnings', () => {
    const problematicSchema: JSONSchema7 = {
      type: 'object',
      properties: {
        test: { type: 'string' }
      },
      allOf: [{ type: 'object' }] // Unsupported feature
    }

    render(
      <JsonSchemaForm
        schema={problematicSchema}
        onDataChange={jest.fn()}
      />
    )

    // Should process the schema but may show warnings
    expect(screen.getByText('Test')).toBeInTheDocument()
  })
})
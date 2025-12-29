import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { JsonSchemaForm } from '../JsonSchemaForm'
import { JSONSchema7 } from 'json-schema'

describe('JsonSchemaForm - Schema Update Integration', () => {
  const initialSchema: JSONSchema7 = {
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Full Name' },
      age: { type: 'number', title: 'Age' },
      email: { type: 'string', format: 'email', title: 'Email Address' }
    },
    required: ['name']
  }

  const updatedSchema: JSONSchema7 = {
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Full Name' },
      phone: { type: 'string', title: 'Phone Number' },
      address: { 
        type: 'object',
        title: 'Address',
        properties: {
          street: { type: 'string', title: 'Street' },
          city: { type: 'string', title: 'City' }
        }
      }
    },
    required: ['name', 'phone']
  }

  it('should re-render form when schema changes and preserve compatible data', () => {
    const onDataChange = jest.fn()
    const initialData = {
      name: 'John Doe',
      age: 30,
      email: 'john@example.com'
    }

    const { rerender } = render(
      <JsonSchemaForm
        schema={initialSchema}
        initialData={initialData}
        onDataChange={onDataChange}
      />
    )

    // Verify initial form fields are rendered
    expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Age/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email Address/)).toBeInTheDocument()

    // Verify initial data is populated
    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument()
    expect(screen.getByDisplayValue('30')).toBeInTheDocument()
    expect(screen.getByDisplayValue('john@example.com')).toBeInTheDocument()

    // Update schema - this should trigger re-rendering
    rerender(
      <JsonSchemaForm
        schema={updatedSchema}
        initialData={initialData}
        onDataChange={onDataChange}
      />
    )

    // Verify new form fields are rendered
    expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Phone Number/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Street/)).toBeInTheDocument()
    expect(screen.getByLabelText(/City/)).toBeInTheDocument()

    // Verify old fields are removed
    expect(screen.queryByLabelText(/Age/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Email Address/)).not.toBeInTheDocument()

    // Verify compatible data is preserved (name should still be there)
    expect(screen.getByDisplayValue('John Doe')).toBeInTheDocument()

    // Verify incompatible data is removed (age and email fields don't exist anymore)
    expect(screen.queryByDisplayValue('30')).not.toBeInTheDocument()
    expect(screen.queryByDisplayValue('john@example.com')).not.toBeInTheDocument()
  })

  it('should handle field addition correctly', () => {
    const onDataChange = jest.fn()

    const { rerender } = render(
      <JsonSchemaForm
        schema={initialSchema}
        onDataChange={onDataChange}
      />
    )

    // Initially should have 3 fields
    expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Age/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Email Address/)).toBeInTheDocument()

    // Update to schema with new fields
    rerender(
      <JsonSchemaForm
        schema={updatedSchema}
        onDataChange={onDataChange}
      />
    )

    // Should now have the new fields
    expect(screen.getByLabelText(/Full Name/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Phone Number/)).toBeInTheDocument()
    expect(screen.getByLabelText(/Street/)).toBeInTheDocument()
    expect(screen.getByLabelText(/City/)).toBeInTheDocument()

    // Old fields should be removed
    expect(screen.queryByLabelText(/Age/)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Email Address/)).not.toBeInTheDocument()
  })

  it('should call onDataChange with preserved data after schema update', () => {
    const onDataChange = jest.fn()
    const initialData = { name: 'Jane Doe', age: 25, email: 'jane@example.com' }

    const { rerender } = render(
      <JsonSchemaForm
        schema={initialSchema}
        initialData={initialData}
        onDataChange={onDataChange}
      />
    )

    // Clear previous calls from initial render
    onDataChange.mockClear()

    // Update schema
    rerender(
      <JsonSchemaForm
        schema={updatedSchema}
        initialData={initialData}
        onDataChange={onDataChange}
      />
    )

    // Should call onDataChange with preserved data
    // Note: The form will be invalid because phone is required but missing
    expect(onDataChange).toHaveBeenCalledWith(
      { name: 'Jane Doe' }, // Only name is preserved
      false // Invalid because phone is required
    )
  })

  it('should allow interaction with new fields after schema update', () => {
    const onDataChange = jest.fn()

    const { rerender } = render(
      <JsonSchemaForm
        schema={initialSchema}
        onDataChange={onDataChange}
      />
    )

    // Update to schema with phone field
    rerender(
      <JsonSchemaForm
        schema={updatedSchema}
        onDataChange={onDataChange}
      />
    )

    // Clear previous calls
    onDataChange.mockClear()

    // Interact with new phone field
    const phoneInput = screen.getByLabelText(/Phone Number/)
    fireEvent.change(phoneInput, { target: { value: '555-1234' } })

    // Should call onDataChange with the new phone value
    expect(onDataChange).toHaveBeenCalledWith(
      expect.objectContaining({
        phone: '555-1234'
      }),
      expect.any(Boolean)
    )
  })
})
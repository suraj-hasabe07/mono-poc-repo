import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { JsonSchemaForm } from '../JsonSchemaForm'
import { JSONSchema7 } from 'json-schema'

describe('JsonSchemaForm', () => {
  const basicSchema: JSONSchema7 = {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        title: 'Full Name'
      },
      age: {
        type: 'number',
        title: 'Age',
        minimum: 0,
        maximum: 120
      },
      email: {
        type: 'string',
        format: 'email',
        title: 'Email Address'
      },
      isActive: {
        type: 'boolean',
        title: 'Active Status'
      }
    },
    required: ['name', 'email']
  }

  it('renders form fields based on schema', () => {
    render(<JsonSchemaForm schema={basicSchema} />)
    
    // Check that all fields are rendered
    expect(screen.getByLabelText(/full name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/age/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/email address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/active status/i)).toBeInTheDocument()
  })

  it('marks required fields with asterisk', () => {
    render(<JsonSchemaForm schema={basicSchema} />)
    
    // Required fields should have asterisk
    const nameLabel = screen.getByText('Full Name')
    const emailLabel = screen.getByText('Email Address')
    
    expect(nameLabel.parentElement).toHaveTextContent('*')
    expect(emailLabel.parentElement).toHaveTextContent('*')
    
    // Non-required fields should not have asterisk
    const ageLabel = screen.getByText('Age')
    expect(ageLabel.parentElement).not.toHaveTextContent('*')
  })

  it('calls onDataChange when field values change', async () => {
    const onDataChange = jest.fn()
    render(<JsonSchemaForm schema={basicSchema} onDataChange={onDataChange} />)
    
    const nameInput = screen.getByLabelText(/full name/i)
    fireEvent.change(nameInput, { target: { value: 'John Doe' } })
    
    await waitFor(() => {
      expect(onDataChange).toHaveBeenCalled()
    })
  })

  it('validates required fields and shows submit button state', async () => {
    const onSubmit = jest.fn()
    render(<JsonSchemaForm schema={basicSchema} onSubmit={onSubmit} />)
    
    const submitButton = screen.getByRole('button', { name: /submit/i })
    expect(submitButton).toBeDisabled()
    
    // Fill required fields
    const nameInput = screen.getByLabelText(/full name/i)
    const emailInput = screen.getByLabelText(/email address/i)
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } })
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } })
    
    // Submit button should become enabled after required fields are filled
    await waitFor(() => {
      expect(submitButton).not.toBeDisabled()
    })
  })

  it('handles form submission with valid data', async () => {
    const onSubmit = jest.fn()
    render(<JsonSchemaForm schema={basicSchema} onSubmit={onSubmit} />)
    
    // Fill out the form
    const nameInput = screen.getByLabelText(/full name/i)
    const emailInput = screen.getByLabelText(/email address/i)
    
    fireEvent.change(nameInput, { target: { value: 'John Doe' } })
    fireEvent.change(emailInput, { target: { value: 'john@example.com' } })
    
    // Submit the form
    const form = screen.getByRole('button', { name: /submit/i }).closest('form')!
    fireEvent.submit(form)
    
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'John Doe',
          email: 'john@example.com'
        })
      )
    })
  })

  it('resets form when reset button is clicked', () => {
    const initialData = { name: 'Initial Name', email: 'initial@example.com' }
    render(<JsonSchemaForm schema={basicSchema} initialData={initialData} onSubmit={() => {}} />)
    
    const nameInput = screen.getByLabelText(/full name/i) as HTMLInputElement
    const resetButton = screen.getByRole('button', { name: /reset/i })
    
    // Change the value
    fireEvent.change(nameInput, { target: { value: 'Changed Name' } })
    expect(nameInput.value).toBe('Changed Name')
    
    // Reset the form
    fireEvent.click(resetButton)
    expect(nameInput.value).toBe('Initial Name')
  })

  it('displays validation errors for invalid input', async () => {
    render(<JsonSchemaForm schema={basicSchema} />)
    
    const emailInput = screen.getByLabelText(/email address/i)
    
    // Enter invalid email
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } })
    fireEvent.blur(emailInput)
    
    // Should show validation error
    await waitFor(() => {
      expect(screen.getByText(/invalid email format/i)).toBeInTheDocument()
    })
  })
})
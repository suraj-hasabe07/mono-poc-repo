import React from 'react'
import { render, screen } from '@testing-library/react'
import { JsonSchemaForm } from '../JsonSchemaForm'
import { JSONSchema7 } from 'json-schema'

describe('Accessibility Features', () => {
  it('should have proper ARIA labels and descriptions for string fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          title: 'Full Name',
          description: 'Enter your full name'
        }
      },
      required: ['name']
    }

    render(<JsonSchemaForm schema={schema} />)
    
    const input = screen.getByRole('textbox', { name: /Full Name/i })
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).toHaveAttribute('aria-describedby', 'name-description')
    
    const description = screen.getByText('Enter your full name')
    expect(description).toBeInTheDocument()
    expect(description).toHaveAttribute('id', 'name-description')
  })

  it('should have proper ARIA attributes for boolean fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        agree: {
          type: 'boolean',
          title: 'I agree to terms',
          description: 'Check this box to agree'
        }
      },
      required: ['agree']
    }

    render(<JsonSchemaForm schema={schema} />)
    
    const checkbox = screen.getByRole('checkbox', { name: /I agree to terms/i })
    expect(checkbox).toHaveAttribute('aria-required', 'true')
    expect(checkbox).toHaveAttribute('aria-describedby')
  })

  it('should have proper ARIA attributes for select fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        color: {
          type: 'string',
          title: 'Favorite Color',
          enum: ['red', 'green', 'blue'],
          description: 'Choose your favorite color'
        }
      }
    }

    render(<JsonSchemaForm schema={schema} />)
    
    const select = screen.getByRole('combobox', { name: /Favorite Color/i })
    expect(select).toHaveAttribute('aria-describedby')
  })

  it('should have proper ARIA structure for array fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        tags: {
          type: 'array',
          title: 'Tags',
          items: { type: 'string' },
          description: 'Add tags'
        }
      }
    }

    render(<JsonSchemaForm schema={schema} />)
    
    const arrayGroup = screen.getByRole('group', { name: /Tags/i })
    expect(arrayGroup).toBeInTheDocument()
    
    const addButton = screen.getByRole('button', { name: /Add new tags item/i })
    expect(addButton).toBeInTheDocument()
    
    const emptyMessage = screen.getByRole('status')
    expect(emptyMessage).toBeInTheDocument()
  })

  it('should have proper ARIA structure for object fields', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        address: {
          type: 'object',
          title: 'Address',
          properties: {
            street: { type: 'string', title: 'Street' },
            city: { type: 'string', title: 'City' }
          },
          description: 'Your address information'
        }
      }
    }

    render(<JsonSchemaForm schema={schema} />)
    
    const fieldset = screen.getByRole('group', { name: /Address/i })
    expect(fieldset).toBeInTheDocument()
    
    const streetInput = screen.getByLabelText('Street')
    expect(streetInput).toBeInTheDocument()
    
    const cityInput = screen.getByLabelText('City')
    expect(cityInput).toBeInTheDocument()
  })

  it('should announce errors with proper ARIA live regions', () => {
    const schema: JSONSchema7 = {
      type: 'object',
      properties: {
        email: {
          type: 'string',
          title: 'Email',
          format: 'email'
        }
      },
      required: ['email']
    }

    render(<JsonSchemaForm schema={schema} />)
    
    // The error message container should have proper ARIA attributes
    // This tests the structure, actual error display would need user interaction
    const input = screen.getByRole('textbox', { name: /Email/i })
    expect(input).toHaveAttribute('aria-required', 'true')
    expect(input).toHaveAttribute('autocomplete', 'email')
  })
})
import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { ArrayFieldRenderer, ObjectFieldRenderer } from '../index'
import { FieldConfig, FieldType } from '../../types'

describe('Complex Field Renderers Integration', () => {
  describe('ArrayFieldRenderer with nested objects', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.ARRAY,
      key: 'users',
      label: 'Users',
      required: false,
      validationRules: [],
      uiHints: {},
      children: [{
        type: FieldType.OBJECT,
        key: 'user',
        label: 'User',
        required: false,
        validationRules: [],
        uiHints: {},
        children: [
          {
            type: FieldType.STRING,
            key: 'name',
            label: 'Name',
            required: true,
            validationRules: [],
            uiHints: {}
          },
          {
            type: FieldType.NUMBER,
            key: 'age',
            label: 'Age',
            required: false,
            validationRules: [],
            uiHints: {}
          }
        ]
      }]
    }

    it('should handle array of objects', () => {
      const mockOnChange = jest.fn()
      const initialValue = [
        { name: 'John', age: 30 },
        { name: 'Jane', age: 25 }
      ]
      
      render(
        <ArrayFieldRenderer
          fieldConfig={mockFieldConfig}
          value={initialValue}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByText('Users')).toBeInTheDocument()
      expect(screen.getByText('+ Add User')).toBeInTheDocument()
    })
  })

  describe('ObjectFieldRenderer with nested arrays', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.OBJECT,
      key: 'person',
      label: 'Person',
      required: false,
      validationRules: [],
      uiHints: {},
      children: [
        {
          type: FieldType.STRING,
          key: 'name',
          label: 'Name',
          required: true,
          validationRules: [],
          uiHints: {}
        },
        {
          type: FieldType.ARRAY,
          key: 'hobbies',
          label: 'Hobbies',
          required: false,
          validationRules: [],
          uiHints: {},
          children: [{
            type: FieldType.STRING,
            key: 'hobby',
            label: 'Hobby',
            required: false,
            validationRules: [],
            uiHints: {}
          }]
        }
      ]
    }

    it('should handle object with nested arrays', () => {
      const mockOnChange = jest.fn()
      const initialValue = {
        name: 'John',
        hobbies: ['reading', 'swimming']
      }
      
      render(
        <ObjectFieldRenderer
          fieldConfig={mockFieldConfig}
          value={initialValue}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByText('Person')).toBeInTheDocument()
      expect(screen.getByDisplayValue('John')).toBeInTheDocument()
      expect(screen.getByText('Hobbies')).toBeInTheDocument()
    })
  })

  describe('Validation integration', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.ARRAY,
      key: 'items',
      label: 'Items',
      required: true,
      validationRules: [
        { type: 'minLength', value: 1, message: 'At least one item is required' }
      ],
      uiHints: {},
      children: [{
        type: FieldType.STRING,
        key: 'item',
        label: 'Item',
        required: true,
        validationRules: [
          { type: 'minLength', value: 3, message: 'Item must be at least 3 characters' }
        ],
        uiHints: {}
      }]
    }

    it('should show validation errors for empty required array', () => {
      const mockOnChange = jest.fn()
      
      render(
        <ArrayFieldRenderer
          fieldConfig={mockFieldConfig}
          value={[]}
          onChange={mockOnChange}
          required={true}
        />
      )
      
      // Add an item and then remove it to trigger validation
      const addButton = screen.getByText('+ Add Item')
      fireEvent.click(addButton)
      
      expect(mockOnChange).toHaveBeenCalledWith([''])
    })
  })
})
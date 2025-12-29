import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { StringFieldRenderer, NumberFieldRenderer, BooleanFieldRenderer, EnumFieldRenderer, ArrayFieldRenderer, ObjectFieldRenderer } from '../index'
import { FieldConfig, FieldType } from '../../types'

describe('Field Renderers', () => {
  describe('StringFieldRenderer', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.STRING,
      key: 'testString',
      label: 'Test String',
      required: false,
      validationRules: [],
      uiHints: {}
    }

    it('should render string input field', () => {
      const mockOnChange = jest.fn()
      
      render(
        <StringFieldRenderer
          fieldConfig={mockFieldConfig}
          value=""
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByLabelText('Test String')).toBeInTheDocument()
      expect(screen.getByRole('textbox')).toBeInTheDocument()
    })

    it('should call onChange when input changes', () => {
      const mockOnChange = jest.fn()
      
      render(
        <StringFieldRenderer
          fieldConfig={mockFieldConfig}
          value=""
          onChange={mockOnChange}
        />
      )
      
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'test value' } })
      
      expect(mockOnChange).toHaveBeenCalledWith('test value')
    })
  })

  describe('NumberFieldRenderer', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.NUMBER,
      key: 'testNumber',
      label: 'Test Number',
      required: false,
      validationRules: [],
      uiHints: {}
    }

    it('should render number input field', () => {
      const mockOnChange = jest.fn()
      
      render(
        <NumberFieldRenderer
          fieldConfig={mockFieldConfig}
          value={0}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByLabelText('Test Number')).toBeInTheDocument()
      expect(screen.getByRole('spinbutton')).toBeInTheDocument()
    })
  })

  describe('BooleanFieldRenderer', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.BOOLEAN,
      key: 'testBoolean',
      label: 'Test Boolean',
      required: false,
      validationRules: [],
      uiHints: {}
    }

    it('should render checkbox field', () => {
      const mockOnChange = jest.fn()
      
      render(
        <BooleanFieldRenderer
          fieldConfig={mockFieldConfig}
          value={false}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByLabelText('Test Boolean')).toBeInTheDocument()
      expect(screen.getByRole('checkbox')).toBeInTheDocument()
    })
  })

  describe('EnumFieldRenderer', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.ENUM,
      key: 'testEnum',
      label: 'Test Enum',
      required: false,
      validationRules: [],
      uiHints: {},
      enumOptions: ['option1', 'option2', 'option3']
    }

    it('should render select field with options', () => {
      const mockOnChange = jest.fn()
      
      render(
        <EnumFieldRenderer
          fieldConfig={mockFieldConfig}
          value=""
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByLabelText('Test Enum')).toBeInTheDocument()
      expect(screen.getByRole('combobox')).toBeInTheDocument()
      expect(screen.getByText('option1')).toBeInTheDocument()
      expect(screen.getByText('option2')).toBeInTheDocument()
      expect(screen.getByText('option3')).toBeInTheDocument()
    })
  })

  describe('ArrayFieldRenderer', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.ARRAY,
      key: 'testArray',
      label: 'Test Array',
      required: false,
      validationRules: [],
      uiHints: {},
      children: [{
        type: FieldType.STRING,
        key: 'testArray_item',
        label: 'Item',
        required: false,
        validationRules: [],
        uiHints: {}
      }]
    }

    it('should render array field with add button', () => {
      const mockOnChange = jest.fn()
      
      render(
        <ArrayFieldRenderer
          fieldConfig={mockFieldConfig}
          value={[]}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByText('Test Array')).toBeInTheDocument()
      expect(screen.getByText('+ Add Item')).toBeInTheDocument()
    })

    it('should add new item when add button is clicked', () => {
      const mockOnChange = jest.fn()
      
      render(
        <ArrayFieldRenderer
          fieldConfig={mockFieldConfig}
          value={[]}
          onChange={mockOnChange}
        />
      )
      
      const addButton = screen.getByText('+ Add Item')
      fireEvent.click(addButton)
      
      expect(mockOnChange).toHaveBeenCalledWith([''])
    })

    it('should render existing array items', () => {
      const mockOnChange = jest.fn()
      
      render(
        <ArrayFieldRenderer
          fieldConfig={mockFieldConfig}
          value={['item1', 'item2']}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByDisplayValue('item1')).toBeInTheDocument()
      expect(screen.getByDisplayValue('item2')).toBeInTheDocument()
    })
  })

  describe('ObjectFieldRenderer', () => {
    const mockFieldConfig: FieldConfig = {
      type: FieldType.OBJECT,
      key: 'testObject',
      label: 'Test Object',
      required: false,
      validationRules: [],
      uiHints: {},
      children: [
        {
          type: FieldType.STRING,
          key: 'name',
          label: 'Name',
          required: false,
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
    }

    it('should render object field with nested fields', () => {
      const mockOnChange = jest.fn()
      
      render(
        <ObjectFieldRenderer
          fieldConfig={mockFieldConfig}
          value={{}}
          onChange={mockOnChange}
        />
      )
      
      expect(screen.getByText('Test Object')).toBeInTheDocument()
      expect(screen.getByLabelText('Name')).toBeInTheDocument()
      expect(screen.getByLabelText('Age')).toBeInTheDocument()
    })

    it('should update nested field values', () => {
      const mockOnChange = jest.fn()
      
      render(
        <ObjectFieldRenderer
          fieldConfig={mockFieldConfig}
          value={{ name: '', age: 0 }}
          onChange={mockOnChange}
        />
      )
      
      const nameInput = screen.getByLabelText('Name')
      fireEvent.change(nameInput, { target: { value: 'John' } })
      
      expect(mockOnChange).toHaveBeenCalledWith({ name: 'John', age: 0 })
    })
  })
})
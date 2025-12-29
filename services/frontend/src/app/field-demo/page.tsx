'use client'

import React, { useState, useCallback } from 'react'
import { JsonSchemaForm } from '../../components/JsonSchemaForm'
import { allFieldsSchema } from '../../examples/schemas'

export default function FieldDemo() {
  const [formData, setFormData] = useState<any>({})
  const [isValid, setIsValid] = useState(false)
  const [submittedData, setSubmittedData] = useState<any>(null)

  const handleDataChange = useCallback((data: any, valid: boolean) => {
    setFormData(data)
    setIsValid(valid)
  }, [])

  const handleSubmit = useCallback((data: any) => {
    setSubmittedData(data)
    console.log('Form submitted:', data)
  }, [])

  const resetForm = () => {
    setFormData({})
    setSubmittedData(null)
    setIsValid(false)
  }

  const fieldTypes = [
    { name: 'Text Field', description: 'Basic string input with validation' },
    { name: 'Email Field', description: 'Email format validation' },
    { name: 'Password Field', description: 'Password input field' },
    { name: 'Textarea Field', description: 'Multi-line text input' },
    { name: 'Integer Field', description: 'Whole numbers with min/max' },
    { name: 'Number Field', description: 'Decimal numbers allowed' },
    { name: 'Boolean Field', description: 'Checkbox input' },
    { name: 'Select Field', description: 'Dropdown with options' },
    { name: 'Date Field', description: 'Date picker input' },
    { name: 'String Array', description: 'Dynamic list of text items' },
    { name: 'Object Field', description: 'Nested object with sub-fields' },
    { name: 'Object Array', description: 'List of structured objects' }
  ]

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-50">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Field Types Demonstration
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            A comprehensive showcase of all supported field types in the JSON Schema Form component.
            Each field demonstrates different validation rules, input types, and data structures.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-semibold text-gray-800">
                  Interactive Form Demo
                </h2>
                <div className="flex items-center gap-4">
                  <div className="flex items-center">
                    <span className="text-sm font-medium text-gray-600 mr-2">Valid:</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      isValid 
                        ? 'bg-green-100 text-green-800' 
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {isValid ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <button
                    onClick={resetForm}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </div>
              
              <JsonSchemaForm
                schema={allFieldsSchema}
                initialData={{}}
                onDataChange={handleDataChange}
                onSubmit={handleSubmit}
                className="field-demo-form"
              />
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Field Types List */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Field Types Included
              </h3>
              <div className="space-y-3">
                {fieldTypes.map((field, index) => (
                  <div key={index} className="flex items-start">
                    <span className="w-2 h-2 rounded-full bg-blue-500 mr-3 mt-2 flex-shrink-0"></span>
                    <div>
                      <div className="font-medium text-gray-800 text-sm">{field.name}</div>
                      <div className="text-xs text-gray-600">{field.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Current Data */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Form Data
              </h3>
              <div className="bg-gray-50 rounded-md p-4">
                <pre className="text-xs text-gray-700 overflow-auto max-h-64">
                  {Object.keys(formData).length > 0 
                    ? JSON.stringify(formData, null, 2)
                    : '// Data appears here as you fill the form'
                  }
                </pre>
              </div>
            </div>

            {/* Submitted Data */}
            {submittedData && (
              <div className="bg-white rounded-lg shadow-md p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">
                  Submitted Data
                </h3>
                <div className="bg-green-50 rounded-md p-4">
                  <pre className="text-xs text-green-700 overflow-auto max-h-64">
                    {JSON.stringify(submittedData, null, 2)}
                  </pre>
                </div>
                <div className="mt-3 text-xs text-green-600">
                  ✓ Submitted at {new Date().toLocaleTimeString()}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Field Type Details */}
        <div className="mt-12 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-semibold text-gray-800 mb-6">
            Field Type Details
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">String Fields</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Text input with length validation</li>
                <li>• Email format validation</li>
                <li>• Password field (masked input)</li>
                <li>• Textarea for longer text</li>
              </ul>
            </div>
            
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Number Fields</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Integer field (whole numbers)</li>
                <li>• Number field (decimals allowed)</li>
                <li>• Min/max value validation</li>
                <li>• Step/multiple validation</li>
              </ul>
            </div>
            
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Selection Fields</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Boolean checkbox</li>
                <li>• Select dropdown</li>
                <li>• Enum with predefined options</li>
                <li>• Default value support</li>
              </ul>
            </div>
            
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Date & Time</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Date picker input</li>
                <li>• Format validation</li>
                <li>• Browser native support</li>
                <li>• ISO date format</li>
              </ul>
            </div>
            
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Array Fields</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Dynamic string arrays</li>
                <li>• Add/remove items</li>
                <li>• Array length validation</li>
                <li>• Item reordering</li>
              </ul>
            </div>
            
            <div className="p-4 border border-gray-200 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">Complex Fields</h3>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Nested objects</li>
                <li>• Object arrays</li>
                <li>• Multi-level nesting</li>
                <li>• Structured data handling</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="mt-8 text-center">
          <a
            href="/"
            className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            ← Back to Main Demo
          </a>
        </div>
      </div>
    </div>
  )
}
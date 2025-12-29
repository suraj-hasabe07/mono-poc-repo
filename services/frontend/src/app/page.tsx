'use client'

import { useState, useCallback } from 'react'
import { JsonSchemaForm } from '../components/JsonSchemaForm'
import { allSchemas, SchemaKey } from '../examples/schemas'

const tabs = [
  { key: 'allFields' as SchemaKey, label: 'All Fields', description: 'Every field type' },
  { key: 'simple' as SchemaKey, label: 'Simple', description: 'Basic fields' },
  { key: 'complex' as SchemaKey, label: 'Complex', description: 'Nested structures' },
  { key: 'arrays' as SchemaKey, label: 'Arrays', description: 'Array demonstrations' },
  { key: 'validation' as SchemaKey, label: 'Validation', description: 'Advanced validation' }
]

export default function Home() {
  const [selectedSchema, setSelectedSchema] = useState<SchemaKey>('allFields')
  const [formData, setFormData] = useState<any>({})
  const [isValid, setIsValid] = useState(false)

  const currentSchema = allSchemas[selectedSchema]

  const handleDataChange = useCallback((data: any, valid: boolean) => {
    setFormData(data)
    setIsValid(valid)
  }, [])

  const handleSubmit = useCallback((data: any) => {
    console.log('Form submitted:', data)
    alert('Form submitted! Check console for data.')
  }, [])

  const handleTabChange = (schemaKey: SchemaKey) => {
    setSelectedSchema(schemaKey)
    setFormData({})
    setIsValid(false)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            JSON Schema Form Demo
          </h1>
          <p className="text-gray-600">
            Interactive demonstration of form generation from JSON Schema
          </p>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6" aria-label="Tabs">
              {tabs.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => handleTabChange(tab.key)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                    selectedSchema === tab.key
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <div className="text-center">
                    <div>{tab.label}</div>
                    <div className="text-xs text-gray-400 mt-1">{tab.description}</div>
                  </div>
                </button>
              ))}
            </nav>
          </div>

          {/* Form Content */}
          <div className="p-6">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-semibold text-gray-900">
                  {currentSchema.title}
                </h2>
                {currentSchema.description && (
                  <p className="text-sm text-gray-600 mt-1">
                    {currentSchema.description}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500">Valid:</span>
                <span className={`px-2 py-1 rounded text-xs font-medium ${
                  isValid 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-red-100 text-red-800'
                }`}>
                  {isValid ? 'Yes' : 'No'}
                </span>
              </div>
            </div>

            <JsonSchemaForm
              key={selectedSchema}
              schema={currentSchema}
              initialData={{}}
              onDataChange={handleDataChange}
              onSubmit={handleSubmit}
              className="space-y-4"
            />
          </div>
        </div>

        {/* Form Data Display */}
        {Object.keys(formData).length > 0 && (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Current Form Data
            </h3>
            <div className="bg-gray-50 rounded-md p-4">
              <pre className="text-sm text-gray-700 overflow-auto">
                {JSON.stringify(formData, null, 2)}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}


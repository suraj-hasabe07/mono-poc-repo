'use client'

import React, { useState } from 'react';
import {
  SimpleContactExample,
  ProductFormExample,
  SurveyFormExample,
  DynamicSchemaExample,
  ValidationShowcaseExample
} from '../../examples/FormExamples';

type ExampleKey = 'contact' | 'product' | 'survey' | 'dynamic' | 'validation';

const examples = {
  contact: {
    title: 'Simple Contact Form',
    description: 'Basic form with string, email, and text area fields',
    component: SimpleContactExample,
    complexity: 'Beginner',
    features: ['String validation', 'Email format', 'Required fields', 'Length constraints']
  },
  product: {
    title: 'E-commerce Product Form',
    description: 'Product management with arrays, objects, and enums',
    component: ProductFormExample,
    complexity: 'Intermediate',
    features: ['Object nesting', 'Array fields', 'Enum selections', 'Number validation', 'Dynamic lists']
  },
  survey: {
    title: 'Customer Survey',
    description: 'Survey form with ratings, multiple choice, and conditional fields',
    component: SurveyFormExample,
    complexity: 'Intermediate',
    features: ['Rating scales', 'Multiple selection', 'Optional fields', 'Text areas', 'Enum arrays']
  },
  dynamic: {
    title: 'Dynamic Schema Updates',
    description: 'Demonstrates real-time schema changes and data preservation',
    component: DynamicSchemaExample,
    complexity: 'Advanced',
    features: ['Schema switching', 'Data preservation', 'Form re-rendering', 'Backward compatibility']
  },
  validation: {
    title: 'Validation Showcase',
    description: 'Advanced validation patterns and real-time feedback',
    component: ValidationShowcaseExample,
    complexity: 'Advanced',
    features: ['Regex patterns', 'Format validation', 'Range constraints', 'Real-time feedback', 'Custom messages']
  }
};

export default function ExamplesPage() {
  const [selectedExample, setSelectedExample] = useState<ExampleKey>('contact');
  const [showCode, setShowCode] = useState(false);

  const currentExample = examples[selectedExample];
  const CurrentComponent = currentExample.component;

  const getComplexityColor = (complexity: string) => {
    switch (complexity) {
      case 'Beginner': return 'bg-green-100 text-green-800';
      case 'Intermediate': return 'bg-yellow-100 text-yellow-800';
      case 'Advanced': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="min-h-screen p-4 md:p-8 bg-gray-50">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Form Examples & Use Cases
          </h1>
          <p className="text-lg text-gray-600 max-w-3xl mx-auto">
            Explore real-world examples of the JSON Schema Form component in action.
            Each example demonstrates different features and complexity levels.
          </p>
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Choose an Example</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {Object.entries(examples).map(([key, example]) => (
              <button
                key={key}
                onClick={() => setSelectedExample(key as ExampleKey)}
                className={`p-4 rounded-lg border-2 transition-all text-left ${
                  selectedExample === key
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-medium text-gray-900 text-sm">{example.title}</h3>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${getComplexityColor(example.complexity)}`}>
                    {example.complexity}
                  </span>
                </div>
                <p className="text-xs text-gray-600 mb-3">{example.description}</p>
                <div className="flex flex-wrap gap-1">
                  {example.features.slice(0, 2).map((feature, idx) => (
                    <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                      {feature}
                    </span>
                  ))}
                  {example.features.length > 2 && (
                    <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
                      +{example.features.length - 2} more
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-4 gap-8">
          {/* Example Demo */}
          <div className="xl:col-span-3">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-semibold text-gray-800">
                    {currentExample.title}
                  </h2>
                  <p className="text-gray-600 mt-1">{currentExample.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getComplexityColor(currentExample.complexity)}`}>
                    {currentExample.complexity}
                  </span>
                  <button
                    onClick={() => setShowCode(!showCode)}
                    className="px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                  >
                    {showCode ? 'Hide' : 'Show'} Code
                  </button>
                </div>
              </div>

              {showCode && (
                <div className="mb-6 bg-gray-50 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-800 mb-2">Implementation Code:</h3>
                  <pre className="text-xs text-gray-700 overflow-auto max-h-64">
{getExampleCode(selectedExample)}
                  </pre>
                </div>
              )}

              <div className="border-t pt-6">
                <CurrentComponent />
              </div>
            </div>
          </div>

          {/* Example Info */}
          <div className="space-y-6">
            {/* Features */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Features Demonstrated
              </h3>
              <div className="space-y-2">
                {currentExample.features.map((feature, index) => (
                  <div key={index} className="flex items-center">
                    <span className="w-2 h-2 bg-blue-500 rounded-full mr-3"></span>
                    <span className="text-gray-700">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Use Cases */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Real-World Use Cases
              </h3>
              <div className="space-y-2 text-sm text-gray-600">
                {getUseCases(selectedExample).map((useCase, index) => (
                  <div key={index} className="flex items-start">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full mr-2 mt-2"></span>
                    <span>{useCase}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Implementation Tips */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Implementation Tips
              </h3>
              <div className="space-y-2 text-sm text-gray-600">
                {getImplementationTips(selectedExample).map((tip, index) => (
                  <div key={index} className="flex items-start">
                    <span className="w-1.5 h-1.5 bg-yellow-500 rounded-full mr-2 mt-2"></span>
                    <span>{tip}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Navigation */}
            <div className="bg-white rounded-lg shadow-md p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                Quick Navigation
              </h3>
              <div className="space-y-2">
                <a
                  href="/"
                  className="block px-3 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded transition-colors"
                >
                  ← Back to Main Demo
                </a>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="block px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 rounded transition-colors"
                >
                  ↑ Back to Top
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-12 bg-white rounded-lg shadow-md p-6 text-center">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Ready to Build Your Own Forms?
          </h2>
          <p className="text-gray-600 mb-4">
            The JSON Schema Form component makes it easy to create dynamic, validated forms
            from any JSON Schema definition. Start with a simple schema and expand as needed.
          </p>
          <div className="flex justify-center gap-4">
            <a
              href="/"
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              Try Interactive Demo
            </a>
            <button
              onClick={() => {
                const exampleKeys = Object.keys(examples);
                const currentIndex = exampleKeys.indexOf(selectedExample);
                const nextIndex = (currentIndex + 1) % exampleKeys.length;
                setSelectedExample(exampleKeys[nextIndex] as ExampleKey);
              }}
              className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
            >
              Next Example
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper functions
function getExampleCode(exampleKey: ExampleKey): string {
  const codeExamples = {
    contact: `const schema = {
  type: 'object',
  title: 'Contact Us',
  properties: {
    name: {
      type: 'string',
      title: 'Full Name',
      minLength: 2
    },
    email: {
      type: 'string',
      title: 'Email',
      format: 'email'
    },
    message: {
      type: 'string',
      title: 'Message',
      minLength: 10,
      maxLength: 500
    }
  },
  required: ['name', 'email', 'message']
};

<JsonSchemaForm
  schema={schema}
  onSubmit={(data) => {
    console.log('Contact form:', data);
  }}
/>`,
    product: `const schema = {
  type: 'object',
  title: 'Add Product',
  properties: {
    name: { type: 'string', title: 'Product Name' },
    price: { type: 'number', title: 'Price ($)', minimum: 0.01 },
    category: {
      type: 'string',
      title: 'Category',
      enum: ['Electronics', 'Clothing', 'Books']
    },
    tags: {
      type: 'array',
      title: 'Tags',
      items: { type: 'string' }
    }
  }
};`,
    survey: `const schema = {
  type: 'object',
  title: 'Customer Survey',
  properties: {
    satisfaction: {
      type: 'string',
      enum: ['Very Satisfied', 'Satisfied', 'Neutral']
    },
    rating: {
      type: 'integer',
      minimum: 1,
      maximum: 10
    },
    improvements: {
      type: 'array',
      items: {
        type: 'string',
        enum: ['Service', 'Quality', 'Pricing']
      }
    }
  }
};`,
    dynamic: `// Switch between schemas dynamically
const [schemaType, setSchemaType] = useState('basic');
const currentSchema = schemaType === 'basic' ? basicSchema : advancedSchema;

<JsonSchemaForm
  key={schemaType} // Force re-render
  schema={currentSchema}
  initialData={formData}
  onDataChange={(data) => setFormData(data)}
/>`,
    validation: `const schema = {
  type: 'object',
  properties: {
    username: {
      type: 'string',
      pattern: '^[a-zA-Z0-9_]+$',
      minLength: 3,
      maxLength: 20
    },
    password: {
      type: 'string',
      pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])',
      minLength: 8
    },
    email: {
      type: 'string',
      format: 'email'
    }
  }
};`
  };

  return codeExamples[exampleKey] || '';
}

function getUseCases(exampleKey: ExampleKey): string[] {
  const useCases = {
    contact: [
      'Customer support contact forms',
      'Lead generation forms',
      'Feedback and inquiry forms',
      'Newsletter signup forms'
    ],
    product: [
      'E-commerce product management',
      'Inventory management systems',
      'Content management systems',
      'Asset tracking applications'
    ],
    survey: [
      'Customer satisfaction surveys',
      'Employee feedback forms',
      'Market research questionnaires',
      'Event feedback collection'
    ],
    dynamic: [
      'Multi-step form wizards',
      'Conditional form sections',
      'User preference settings',
      'Progressive form enhancement'
    ],
    validation: [
      'User registration forms',
      'Account settings pages',
      'Data entry applications',
      'Form validation showcases'
    ]
  };

  return useCases[exampleKey] || [];
}

function getImplementationTips(exampleKey: ExampleKey): string[] {
  const tips = {
    contact: [
      'Use format: "email" for automatic email validation',
      'Set minLength and maxLength for text fields',
      'Mark essential fields as required in the schema',
      'Consider adding placeholder text via UI hints'
    ],
    product: [
      'Use enums for predefined categories',
      'Set minimum values for prices and quantities',
      'Use arrays for tags and multiple selections',
      'Nest related properties in objects'
    ],
    survey: [
      'Use integers with min/max for rating scales',
      'Employ enum arrays for multiple choice questions',
      'Make demographic fields optional',
      'Use maxLength for open-ended responses'
    ],
    dynamic: [
      'Use the key prop to force re-renders on schema changes',
      'Preserve compatible data when switching schemas',
      'Consider using initialData to maintain state',
      'Test schema transitions thoroughly'
    ],
    validation: [
      'Use regex patterns for complex validation rules',
      'Provide clear descriptions for validation requirements',
      'Test patterns with various input combinations',
      'Consider user experience when designing validation'
    ]
  };

  return tips[exampleKey] || [];
}
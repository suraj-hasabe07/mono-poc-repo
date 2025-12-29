import React, { useState, useCallback } from 'react';
import { JSONSchema7 } from 'json-schema';
import { JsonSchemaForm } from '../components/JsonSchemaForm';

// Example 1: Simple Contact Form
export const SimpleContactExample: React.FC = () => {
  const [formData, setFormData] = useState<any>({});
  const [isValid, setIsValid] = useState(false);

  const schema: JSONSchema7 = {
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

  const handleDataChange = useCallback((data: any, valid: boolean) => {
    setFormData(data);
    setIsValid(valid);
  }, []);

  const handleSubmit = useCallback((data: any) => {
    alert('Form submitted! Check console for data.');
    console.log('Contact form data:', data);
  }, []);

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-lg shadow">
      <JsonSchemaForm
        schema={schema}
        onDataChange={handleDataChange}
        onSubmit={handleSubmit}
      />
      <div className="mt-4 p-3 bg-gray-50 rounded">
        <div className="text-sm font-medium">Form Status: 
          <span className={isValid ? 'text-green-600' : 'text-red-600'}>
            {isValid ? ' Valid' : ' Invalid'}
          </span>
        </div>
      </div>
    </div>
  );
};

// Example 2: E-commerce Product Form
export const ProductFormExample: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);

  const schema: JSONSchema7 = {
    type: 'object',
    title: 'Add Product',
    properties: {
      name: {
        type: 'string',
        title: 'Product Name',
        minLength: 3
      },
      price: {
        type: 'number',
        title: 'Price ($)',
        minimum: 0.01,
        multipleOf: 0.01
      },
      category: {
        type: 'string',
        title: 'Category',
        enum: ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports']
      },
      inStock: {
        type: 'boolean',
        title: 'In Stock',
        default: true
      },
      tags: {
        type: 'array',
        title: 'Tags',
        items: {
          type: 'string'
        },
        maxItems: 5
      },
      specifications: {
        type: 'object',
        title: 'Specifications',
        properties: {
          weight: {
            type: 'number',
            title: 'Weight (lbs)',
            minimum: 0
          },
          dimensions: {
            type: 'string',
            title: 'Dimensions (L x W x H)'
          },
          color: {
            type: 'string',
            title: 'Color'
          }
        }
      }
    },
    required: ['name', 'price', 'category']
  };

  const handleSubmit = useCallback((data: any) => {
    const newProduct = { ...data, id: Date.now() };
    setProducts(prev => [...prev, newProduct]);
  }, []);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <JsonSchemaForm
          schema={schema}
          onSubmit={handleSubmit}
        />
      </div>
      
      {products.length > 0 && (
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Added Products ({products.length})</h3>
          <div className="space-y-3">
            {products.map((product) => (
              <div key={product.id} className="border rounded p-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-medium">{product.name}</h4>
                    <p className="text-gray-600">{product.category} • ${product.price}</p>
                    {product.tags && product.tags.length > 0 && (
                      <div className="flex gap-1 mt-1">
                        {product.tags.map((tag: string, idx: number) => (
                          <span key={idx} className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded">
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <span className={`px-2 py-1 text-xs rounded ${
                    product.inStock ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                  }`}>
                    {product.inStock ? 'In Stock' : 'Out of Stock'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// Example 3: Survey Form with Conditional Logic
export const SurveyFormExample: React.FC = () => {
  const [responses, setResponses] = useState<any>({});

  const handleDataChange = useCallback((data: any) => {
    setResponses(data);
  }, []);

  const handleSubmit = useCallback((data: any) => {
    alert('Thank you for your feedback!');
    console.log('Survey responses:', data);
  }, []);

  const schema: JSONSchema7 = {
    type: 'object',
    title: 'Customer Satisfaction Survey',
    properties: {
      customerInfo: {
        type: 'object',
        title: 'Customer Information',
        properties: {
          name: {
            type: 'string',
            title: 'Name (Optional)'
          },
          email: {
            type: 'string',
            title: 'Email (Optional)',
            format: 'email'
          }
        }
      },
      satisfaction: {
        type: 'string',
        title: 'Overall Satisfaction',
        enum: ['Very Satisfied', 'Satisfied', 'Neutral', 'Dissatisfied', 'Very Dissatisfied'],
        default: 'Neutral'
      },
      rating: {
        type: 'integer',
        title: 'Rating (1-10)',
        minimum: 1,
        maximum: 10
      },
      wouldRecommend: {
        type: 'boolean',
        title: 'Would you recommend us to others?'
      },
      improvements: {
        type: 'array',
        title: 'Areas for Improvement',
        items: {
          type: 'string',
          enum: ['Customer Service', 'Product Quality', 'Pricing', 'Delivery Speed', 'Website Experience', 'Other']
        },
        uniqueItems: true
      },
      comments: {
        type: 'string',
        title: 'Additional Comments',
        maxLength: 1000
      }
    },
    required: ['satisfaction', 'rating', 'wouldRecommend']
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
      <JsonSchemaForm
        schema={schema}
        onDataChange={handleDataChange}
        onSubmit={handleSubmit}
      />
      
      {Object.keys(responses).length > 0 && (
        <div className="mt-6 p-4 bg-gray-50 rounded">
          <h4 className="font-medium mb-2">Live Preview:</h4>
          <pre className="text-sm text-gray-700 overflow-auto">
            {JSON.stringify(responses, null, 2)}
          </pre>
        </div>
      )}
    </div>
  );
};

// Example 4: Dynamic Schema Update Demo
export const DynamicSchemaExample: React.FC = () => {
  const [schemaType, setSchemaType] = useState<'basic' | 'advanced'>('basic');
  const [formData, setFormData] = useState<any>({});

  const handleDataChange = useCallback((data: any) => {
    setFormData(data);
  }, []);

  const handleSubmit = useCallback((data: any) => {
    console.log('Dynamic form submitted:', data);
  }, []);

  const basicSchema: JSONSchema7 = {
    type: 'object',
    title: 'Basic User Profile',
    properties: {
      name: {
        type: 'string',
        title: 'Name'
      },
      email: {
        type: 'string',
        title: 'Email',
        format: 'email'
      }
    },
    required: ['name', 'email']
  };

  const advancedSchema: JSONSchema7 = {
    type: 'object',
    title: 'Advanced User Profile',
    properties: {
      name: {
        type: 'string',
        title: 'Full Name'
      },
      email: {
        type: 'string',
        title: 'Email Address',
        format: 'email'
      },
      phone: {
        type: 'string',
        title: 'Phone Number',
        pattern: '^[+]?[1-9]?[0-9]{7,15}$'
      },
      address: {
        type: 'object',
        title: 'Address',
        properties: {
          street: { type: 'string', title: 'Street' },
          city: { type: 'string', title: 'City' },
          zipCode: { type: 'string', title: 'ZIP Code' }
        }
      },
      preferences: {
        type: 'object',
        title: 'Preferences',
        properties: {
          notifications: { type: 'boolean', title: 'Email Notifications' },
          theme: { type: 'string', title: 'Theme', enum: ['light', 'dark'] }
        }
      }
    },
    required: ['name', 'email']
  };

  const currentSchema = schemaType === 'basic' ? basicSchema : advancedSchema;

  return (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white p-6 rounded-lg shadow mb-6">
        <div className="flex gap-4 mb-6">
          <button
            onClick={() => setSchemaType('basic')}
            className={`px-4 py-2 rounded ${
              schemaType === 'basic' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            Basic Schema
          </button>
          <button
            onClick={() => setSchemaType('advanced')}
            className={`px-4 py-2 rounded ${
              schemaType === 'advanced' 
                ? 'bg-blue-600 text-white' 
                : 'bg-gray-200 text-gray-700'
            }`}
          >
            Advanced Schema
          </button>
        </div>

        <JsonSchemaForm
          key={schemaType} // Force re-render on schema change
          schema={currentSchema}
          initialData={formData}
          onDataChange={handleDataChange}
          onSubmit={handleSubmit}
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-lg font-semibold mb-4">Schema Update Demo</h3>
        <p className="text-gray-600 mb-4">
          This example demonstrates how the form component handles dynamic schema updates.
          Switch between basic and advanced schemas to see how the form adapts while preserving
          compatible data.
        </p>
        <div className="bg-gray-50 p-4 rounded">
          <h4 className="font-medium mb-2">Current Data:</h4>
          <pre className="text-sm text-gray-700">
            {JSON.stringify(formData, null, 2)}
          </pre>
        </div>
      </div>
    </div>
  );
};

// Example 5: Validation Showcase
export const ValidationShowcaseExample: React.FC = () => {
  const [validationResults, setValidationResults] = useState<any>({});

  const handleDataChange = useCallback((data: any, isValid: boolean) => {
    setValidationResults({ data, isValid, timestamp: new Date().toLocaleTimeString() });
  }, []);

  const handleSubmit = useCallback((data: any) => {
    alert('Validation showcase form submitted successfully!');
    console.log('Validated data:', data);
  }, []);

  const schema: JSONSchema7 = {
    type: 'object',
    title: 'Validation Showcase',
    description: 'Demonstrates various validation patterns and real-time feedback',
    properties: {
      username: {
        type: 'string',
        title: 'Username',
        description: '3-20 characters, letters, numbers, and underscores only',
        minLength: 3,
        maxLength: 20,
        pattern: '^[a-zA-Z0-9_]+$'
      },
      password: {
        type: 'string',
        title: 'Password',
        description: 'Must contain uppercase, lowercase, number, and special character',
        minLength: 8,
        pattern: '^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]'
      },
      email: {
        type: 'string',
        title: 'Email Address',
        format: 'email'
      },
      website: {
        type: 'string',
        title: 'Website URL',
        format: 'uri',
        pattern: '^https?://'
      },
      age: {
        type: 'integer',
        title: 'Age',
        minimum: 13,
        maximum: 120
      },
      salary: {
        type: 'number',
        title: 'Annual Salary',
        minimum: 0,
        multipleOf: 1000
      }
    },
    required: ['username', 'password', 'email']
  };

  return (
    <div className="max-w-2xl mx-auto bg-white p-6 rounded-lg shadow">
      <JsonSchemaForm
        schema={schema}
        onDataChange={handleDataChange}
        onSubmit={handleSubmit}
      />
      
      {validationResults.data && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded">
            <span className="font-medium">Form Status:</span>
            <div className="flex items-center gap-2">
              <span className={`px-2 py-1 rounded text-sm ${
                validationResults.isValid 
                  ? 'bg-green-100 text-green-800' 
                  : 'bg-red-100 text-red-800'
              }`}>
                {validationResults.isValid ? 'All Valid' : 'Has Errors'}
              </span>
              <span className="text-xs text-gray-500">
                Updated: {validationResults.timestamp}
              </span>
            </div>
          </div>
          
          <div className="p-3 bg-gray-50 rounded">
            <h4 className="font-medium mb-2">Validation Tips:</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• Username: Try "user123" or "test_user"</li>
              <li>• Password: Try "MyPass123!" or "SecureP@ss1"</li>
              <li>• Website: Must start with http:// or https://</li>
              <li>• Salary: Must be a multiple of 1000</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export const allExamples = {
  SimpleContactExample,
  ProductFormExample,
  SurveyFormExample,
  DynamicSchemaExample,
  ValidationShowcaseExample
};
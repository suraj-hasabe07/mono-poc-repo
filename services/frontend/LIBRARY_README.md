# JSON Schema Form Component

[![npm version](https://badge.fury.io/js/%40json-schema-form%2Freact-component.svg)](https://badge.fury.io/js/%40json-schema-form%2Freact-component)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg)](http://www.typescriptlang.org/)

A powerful React component that automatically generates dynamic, validated forms from JSON Schema definitions. Built with TypeScript, accessibility in mind, and comprehensive field type support.

## ✨ Features

- 🚀 **Dynamic Form Generation** - Automatically create forms from JSON Schema
- ✅ **Real-time Validation** - Instant feedback with comprehensive validation rules
- 🎯 **Type Safety** - Full TypeScript support with comprehensive type definitions
- ♿ **Accessibility First** - WCAG compliant with ARIA labels and keyboard navigation
- 🔧 **Extensible** - Custom field renderers and validation rules
- 📱 **Responsive** - Mobile-friendly with Tailwind CSS styling
- 🎨 **Customizable** - Flexible styling and theming options
- 🔄 **Dynamic Schema Updates** - Handle schema changes with data preservation
- 🧪 **Well Tested** - Comprehensive test suite with property-based testing

## 📦 Installation

```bash
npm install @json-schema-form/react-component
# or
yarn add @json-schema-form/react-component
# or
pnpm add @json-schema-form/react-component
```

## 🚀 Quick Start

```tsx
import React, { useState } from 'react';
import { JsonSchemaForm } from '@json-schema-form/react-component';
import { JSONSchema7 } from 'json-schema';

const schema: JSONSchema7 = {
  type: 'object',
  title: 'User Registration',
  properties: {
    name: {
      type: 'string',
      title: 'Full Name',
      minLength: 2
    },
    email: {
      type: 'string',
      title: 'Email Address',
      format: 'email'
    },
    age: {
      type: 'integer',
      title: 'Age',
      minimum: 18,
      maximum: 120
    }
  },
  required: ['name', 'email']
};

function MyForm() {
  const [formData, setFormData] = useState({});
  const [isValid, setIsValid] = useState(false);

  return (
    <JsonSchemaForm
      schema={schema}
      onDataChange={(data, valid) => {
        setFormData(data);
        setIsValid(valid);
      }}
      onSubmit={(data) => {
        console.log('Form submitted:', data);
      }}
    />
  );
}
```

## 📚 Documentation

### Component Props

| Prop | Type | Required | Description |
|------|------|----------|-------------|
| `schema` | `JSONSchema7` | ✅ | The JSON Schema definition for the form |
| `initialData` | `any` | ❌ | Initial form data (for editing existing records) |
| `onDataChange` | `(data: any, isValid: boolean) => void` | ❌ | Callback fired when form data changes |
| `onSubmit` | `(data: any) => void` | ❌ | Callback fired when form is submitted |
| `className` | `string` | ❌ | Additional CSS classes for the form container |

### Supported Field Types

| JSON Schema Type | Rendered As | Validation Support |
|------------------|-------------|-------------------|
| `string` | Text input | minLength, maxLength, pattern, format |
| `number` / `integer` | Number input | minimum, maximum, multipleOf |
| `boolean` | Checkbox | - |
| `array` | Dynamic list | minItems, maxItems, uniqueItems |
| `object` | Nested fieldset | Recursive validation |
| `enum` | Select dropdown | Predefined options |

### Validation Features

- **Built-in Formats**: email, uri, date, time, date-time
- **Pattern Matching**: Regular expression validation
- **Range Validation**: Min/max values for numbers
- **Length Constraints**: String and array length validation
- **Required Fields**: Mark fields as mandatory
- **Custom Validation**: Extend with custom validation rules

## 🎯 Advanced Usage

### Dynamic Schema Updates

```tsx
function DynamicForm() {
  const [schemaType, setSchemaType] = useState('basic');
  
  const schemas = {
    basic: { /* basic schema */ },
    advanced: { /* advanced schema */ }
  };

  return (
    <JsonSchemaForm
      key={schemaType} // Force re-render on schema change
      schema={schemas[schemaType]}
      initialData={formData}
      onDataChange={(data) => setFormData(data)}
    />
  );
}
```

### Custom Field Renderers

```tsx
import { FieldRendererProps, StringFieldRenderer } from '@json-schema-form/react-component';

const CustomStringRenderer: React.FC<FieldRendererProps> = (props) => {
  // Custom implementation
  return <StringFieldRenderer {...props} className="custom-field" />;
};
```

### Form Validation Handling

```tsx
function ValidatedForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  return (
    <JsonSchemaForm
      schema={schema}
      onDataChange={(data, isValid) => {
        if (!isValid) {
          // Handle validation errors
          console.log('Form has validation errors');
        }
      }}
    />
  );
}
```

## 🏗️ Schema Examples

### Basic Contact Form

```json
{
  "type": "object",
  "title": "Contact Form",
  "properties": {
    "name": {
      "type": "string",
      "title": "Full Name",
      "minLength": 2,
      "maxLength": 100
    },
    "email": {
      "type": "string",
      "title": "Email Address",
      "format": "email"
    },
    "message": {
      "type": "string",
      "title": "Message",
      "minLength": 10,
      "maxLength": 1000
    }
  },
  "required": ["name", "email", "message"]
}
```

### Complex Nested Form

```json
{
  "type": "object",
  "title": "Employee Registration",
  "properties": {
    "personalInfo": {
      "type": "object",
      "title": "Personal Information",
      "properties": {
        "firstName": { "type": "string", "title": "First Name" },
        "lastName": { "type": "string", "title": "Last Name" },
        "address": {
          "type": "object",
          "title": "Address",
          "properties": {
            "street": { "type": "string", "title": "Street" },
            "city": { "type": "string", "title": "City" },
            "zipCode": { "type": "string", "pattern": "^[0-9]{5}$" }
          }
        }
      }
    },
    "skills": {
      "type": "array",
      "title": "Skills",
      "items": {
        "type": "object",
        "properties": {
          "name": { "type": "string", "title": "Skill Name" },
          "level": {
            "type": "string",
            "title": "Level",
            "enum": ["Beginner", "Intermediate", "Advanced"]
          }
        }
      }
    }
  }
}
```

### Validation Patterns

```json
{
  "type": "object",
  "properties": {
    "username": {
      "type": "string",
      "pattern": "^[a-zA-Z0-9_]{3,20}$",
      "title": "Username",
      "description": "3-20 characters, letters, numbers, and underscores only"
    },
    "password": {
      "type": "string",
      "minLength": 8,
      "pattern": "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])",
      "title": "Password",
      "description": "Must contain uppercase, lowercase, number, and special character"
    },
    "website": {
      "type": "string",
      "format": "uri",
      "pattern": "^https?://",
      "title": "Website URL"
    }
  }
}
```

## 🎨 Styling and Theming

The component uses Tailwind CSS classes by default. You can customize the appearance by:

1. **Override CSS Classes**: Pass custom `className` props
2. **CSS Modules**: Use CSS modules for scoped styling
3. **Styled Components**: Wrap components with styled-components
4. **Custom Renderers**: Create completely custom field renderers

```tsx
// Custom styling example
<JsonSchemaForm
  schema={schema}
  className="my-custom-form bg-white p-6 rounded-lg shadow-md"
/>
```

## ♿ Accessibility

The component is built with accessibility in mind:

- **ARIA Labels**: Automatic ARIA labeling for all form fields
- **Keyboard Navigation**: Full keyboard support for all interactions
- **Screen Reader Support**: Compatible with screen readers
- **Error Announcements**: Validation errors are announced to assistive technologies
- **Focus Management**: Proper focus handling for dynamic content

## 🧪 Testing

The component includes comprehensive testing utilities:

```tsx
import { render, screen, fireEvent } from '@testing-library/react';
import { JsonSchemaForm } from '@json-schema-form/react-component';

test('renders form from schema', () => {
  const schema = {
    type: 'object',
    properties: {
      name: { type: 'string', title: 'Name' }
    }
  };

  render(<JsonSchemaForm schema={schema} />);
  expect(screen.getByLabelText('Name')).toBeInTheDocument();
});
```

## 🔧 API Reference

### Hooks

#### `useSchemaParser()`
Parse JSON Schema into internal field configurations.

#### `useValidationEngine()`
Handle form validation with real-time feedback.

#### `useDataManager(initialData?)`
Manage form state and data synchronization.

### Components

#### `JsonSchemaForm`
Main form component that orchestrates all functionality.

#### Field Renderers
- `StringFieldRenderer` - Text input fields
- `NumberFieldRenderer` - Numeric input fields  
- `BooleanFieldRenderer` - Checkbox controls
- `EnumFieldRenderer` - Select dropdown controls
- `ArrayFieldRenderer` - Dynamic array management
- `ObjectFieldRenderer` - Nested object structures

#### Error Handling
- `ErrorBoundary` - Catch and handle component errors
- `FallbackFieldRenderer` - Fallback for unsupported field types

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guide](CONTRIBUTING.md) for details.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [JSON Schema](https://json-schema.org/) for the specification
- [React](https://reactjs.org/) for the component framework
- [Tailwind CSS](https://tailwindcss.com/) for styling utilities
- [TypeScript](https://www.typescriptlang.org/) for type safety

## 📞 Support

- 📖 [Documentation](https://json-schema-form.github.io/react-component)
- 🐛 [Issue Tracker](https://github.com/json-schema-form/react-component/issues)
- 💬 [Discussions](https://github.com/json-schema-form/react-component/discussions)
- 📧 [Email Support](mailto:support@json-schema-form.dev)

---

Made with ❤️ by the JSON Schema Form Team
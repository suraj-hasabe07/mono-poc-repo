# JSON Schema Form Component - Examples and Documentation

This directory contains comprehensive examples and documentation for the JSON Schema Form component, demonstrating various use cases, complexity levels, and implementation patterns.

## Quick Start

```tsx
import { JsonSchemaForm } from './components/JsonSchemaForm';
import { JSONSchema7 } from 'json-schema';

const schema: JSONSchema7 = {
  type: 'object',
  title: 'My Form',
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
    }
  },
  required: ['name', 'email']
};

function MyForm() {
  return (
    <JsonSchemaForm
      schema={schema}
      onDataChange={(data, isValid) => {
        console.log('Form data:', data, 'Valid:', isValid);
      }}
      onSubmit={(data) => {
        console.log('Form submitted:', data);
      }}
    />
  );
}
```

## Available Examples

### 1. Simple Contact Form (`SimpleContactExample`)
- **Complexity**: Beginner
- **Features**: Basic field types, email validation, required fields
- **Use Cases**: Contact forms, lead generation, feedback forms

### 2. E-commerce Product Form (`ProductFormExample`)
- **Complexity**: Intermediate  
- **Features**: Object nesting, arrays, enums, dynamic lists
- **Use Cases**: Product management, inventory systems, content management

### 3. Customer Survey (`SurveyFormExample`)
- **Complexity**: Intermediate
- **Features**: Rating scales, multiple choice, optional fields
- **Use Cases**: Surveys, feedback collection, market research

### 4. Dynamic Schema Updates (`DynamicSchemaExample`)
- **Complexity**: Advanced
- **Features**: Real-time schema switching, data preservation
- **Use Cases**: Multi-step wizards, conditional forms, progressive enhancement

### 5. Validation Showcase (`ValidationShowcaseExample`)
- **Complexity**: Advanced
- **Features**: Regex patterns, format validation, real-time feedback
- **Use Cases**: Registration forms, data entry, validation demonstrations

## Component API

### Props

```tsx
interface JsonSchemaFormProps {
  schema: JSONSchema7;              // The JSON Schema definition
  initialData?: any;               // Initial form data (optional)
  onDataChange?: (data: any, isValid: boolean) => void;  // Data change callback
  onSubmit?: (data: any) => void;  // Form submission callback
  className?: string;              // CSS class name (optional)
}
```

### Schema Support

The component supports the following JSON Schema features:

#### Field Types
- `string` - Text inputs with validation
- `number` / `integer` - Numeric inputs with range validation
- `boolean` - Checkbox controls
- `array` - Dynamic arrays with add/remove functionality
- `object` - Nested object structures
- `enum` - Select dropdowns with predefined options

#### Validation Rules
- `required` - Mark fields as mandatory
- `minLength` / `maxLength` - String length constraints
- `minimum` / `maximum` - Numeric range validation
- `pattern` - Regular expression validation
- `format` - Built-in formats (email, uri, date, etc.)
- `multipleOf` - Numeric multiple validation

#### Advanced Features
- Nested objects and arrays
- Dynamic schema updates
- Real-time validation feedback
- Accessibility support (ARIA labels, keyboard navigation)
- Error handling and recovery

## Schema Examples

### Basic String Field
```json
{
  "type": "string",
  "title": "Full Name",
  "description": "Enter your full name",
  "minLength": 2,
  "maxLength": 100
}
```

### Number with Validation
```json
{
  "type": "number",
  "title": "Price",
  "minimum": 0,
  "maximum": 1000,
  "multipleOf": 0.01
}
```

### Enum Selection
```json
{
  "type": "string",
  "title": "Category",
  "enum": ["Electronics", "Clothing", "Books"],
  "default": "Electronics"
}
```

### Array of Strings
```json
{
  "type": "array",
  "title": "Tags",
  "items": {
    "type": "string",
    "title": "Tag"
  },
  "maxItems": 5
}
```

### Array of Objects
```json
{
  "type": "array",
  "title": "Team Members",
  "items": {
    "type": "object",
    "properties": {
      "name": { "type": "string", "title": "Name" },
      "role": { "type": "string", "title": "Role" },
      "email": { "type": "string", "format": "email", "title": "Email" }
    },
    "required": ["name", "email"]
  }
}
```

### Nested Objects
```json
{
  "type": "object",
  "title": "Address",
  "properties": {
    "street": { "type": "string", "title": "Street" },
    "city": { "type": "string", "title": "City" },
    "zipCode": { 
      "type": "string", 
      "title": "ZIP Code",
      "pattern": "^[0-9]{5}(-[0-9]{4})?$"
    }
  },
  "required": ["street", "city"]
}
```

## Validation Patterns

### Email Validation
```json
{
  "type": "string",
  "title": "Email",
  "format": "email"
}
```

### Phone Number
```json
{
  "type": "string",
  "title": "Phone",
  "pattern": "^[+]?[1-9]?[0-9]{7,15}$"
}
```

### Password Strength
```json
{
  "type": "string",
  "title": "Password",
  "minLength": 8,
  "pattern": "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]"
}
```

### URL Validation
```json
{
  "type": "string",
  "title": "Website",
  "format": "uri",
  "pattern": "^https?://"
}
```

## Best Practices

### Schema Design
1. **Use descriptive titles and descriptions** for better user experience
2. **Set appropriate validation rules** to guide user input
3. **Mark required fields** explicitly in the schema
4. **Use enums for predefined options** instead of free text when possible
5. **Nest related fields in objects** for better organization

### Form Handling
1. **Handle both data changes and submissions** appropriately
2. **Provide initial data when editing existing records**
3. **Use the key prop** to force re-renders when schemas change
4. **Implement proper error handling** for edge cases

### Performance
1. **Memoize schemas** when they don't change frequently
2. **Use debounced validation** for real-time feedback
3. **Consider virtualization** for large arrays
4. **Optimize re-renders** with React.memo when needed

### Accessibility
1. **Ensure proper ARIA labels** are provided by the schema
2. **Test keyboard navigation** throughout the form
3. **Verify screen reader compatibility** for error messages
4. **Use semantic HTML** elements where possible

## Common Patterns

### Conditional Fields
While not directly supported by JSON Schema, you can implement conditional logic by dynamically updating the schema based on form data.

### Multi-step Forms
Use dynamic schema updates to show different sections of a form progressively.

### Form Validation
Combine JSON Schema validation with custom validation logic for complex business rules.

### Data Transformation
Transform form data before submission to match your API requirements.

## Troubleshooting

### Common Issues

1. **Form not re-rendering on schema change**
   - Solution: Use the `key` prop to force re-renders

2. **Validation not working as expected**
   - Check that validation rules are properly formatted in the schema
   - Ensure required fields are listed in the `required` array

3. **Array fields not updating correctly**
   - Verify that array items have proper schema definitions
   - Check that the `items` property is correctly specified

4. **Nested objects not displaying**
   - Ensure nested objects have `type: "object"` and `properties` defined
   - Check for proper nesting structure in the schema

### Performance Issues

1. **Slow rendering with large forms**
   - Consider breaking large forms into smaller sections
   - Use dynamic schema updates to show sections progressively

2. **Excessive re-renders**
   - Memoize callback functions passed to the component
   - Use React.memo for wrapper components

## Contributing

When adding new examples:

1. Follow the existing naming conventions
2. Include comprehensive documentation
3. Add appropriate TypeScript types
4. Test with various schema configurations
5. Ensure accessibility compliance

## Resources

- [JSON Schema Specification](https://json-schema.org/)
- [JSON Schema Validation Keywords](https://json-schema.org/understanding-json-schema/reference/string.html)
- [React Hook Form with JSON Schema](https://react-hook-form.com/advanced-usage#SchemaValidation)
- [Accessibility Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
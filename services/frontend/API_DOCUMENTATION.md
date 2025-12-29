# JSON Schema Form Component - API Documentation

## Table of Contents

1. [Component API](#component-api)
2. [Hook APIs](#hook-apis)
3. [Type Definitions](#type-definitions)
4. [Utility Functions](#utility-functions)
5. [Error Handling](#error-handling)
6. [Examples](#examples)

## Component API

### JsonSchemaForm

The main form component that generates dynamic forms from JSON Schema definitions.

```tsx
interface JsonSchemaFormProps {
  schema: JSONSchema7;
  initialData?: any;
  onDataChange?: (data: any, isValid: boolean) => void;
  onSubmit?: (data: any) => void;
  className?: string;
}
```

#### Props

| Prop | Type | Required | Default | Description |
|------|------|----------|---------|-------------|
| `schema` | `JSONSchema7` | ✅ | - | The JSON Schema definition that defines the form structure |
| `initialData` | `any` | ❌ | `{}` | Initial data to populate the form (useful for editing) |
| `onDataChange` | `(data: any, isValid: boolean) => void` | ❌ | - | Callback fired whenever form data changes |
| `onSubmit` | `(data: any) => void` | ❌ | - | Callback fired when the form is submitted |
| `className` | `string` | ❌ | - | Additional CSS classes for the form container |

#### Usage Example

```tsx
<JsonSchemaForm
  schema={mySchema}
  initialData={{ name: 'John Doe' }}
  onDataChange={(data, isValid) => {
    console.log('Data:', data, 'Valid:', isValid);
  }}
  onSubmit={(data) => {
    console.log('Submitted:', data);
  }}
  className="my-form-styles"
/>
```

### Field Renderer Components

All field renderers share the same base interface:

```tsx
interface FieldRendererProps {
  fieldConfig: FieldConfig;
  value: any;
  onChange: (value: any) => void;
  onBlur?: () => void;
  error?: string;
  required?: boolean;
}
```

#### StringFieldRenderer

Renders text input fields for string values.

**Supported Schema Properties:**
- `minLength` - Minimum string length
- `maxLength` - Maximum string length  
- `pattern` - Regular expression pattern
- `format` - Built-in formats (email, uri, etc.)

```tsx
// Schema example
{
  "type": "string",
  "title": "Email Address",
  "format": "email",
  "minLength": 5,
  "maxLength": 100
}
```

#### NumberFieldRenderer

Renders numeric input fields for number and integer values.

**Supported Schema Properties:**
- `minimum` - Minimum value
- `maximum` - Maximum value
- `multipleOf` - Value must be multiple of this number
- `exclusiveMinimum` - Exclusive minimum value
- `exclusiveMaximum` - Exclusive maximum value

```tsx
// Schema example
{
  "type": "number",
  "title": "Price",
  "minimum": 0,
  "maximum": 1000,
  "multipleOf": 0.01
}
```

#### BooleanFieldRenderer

Renders checkbox controls for boolean values.

```tsx
// Schema example
{
  "type": "boolean",
  "title": "Subscribe to Newsletter",
  "default": false
}
```

#### EnumFieldRenderer

Renders select dropdown controls for enumerated values.

**Supported Schema Properties:**
- `enum` - Array of allowed values
- `default` - Default selected value

```tsx
// Schema example
{
  "type": "string",
  "title": "Category",
  "enum": ["Electronics", "Clothing", "Books"],
  "default": "Electronics"
}
```

#### ArrayFieldRenderer

Renders dynamic arrays with add/remove functionality.

**Supported Schema Properties:**
- `items` - Schema for array items
- `minItems` - Minimum number of items
- `maxItems` - Maximum number of items
- `uniqueItems` - Whether items must be unique

```tsx
// Schema example
{
  "type": "array",
  "title": "Skills",
  "items": {
    "type": "string",
    "title": "Skill"
  },
  "minItems": 1,
  "maxItems": 10
}
```

#### ObjectFieldRenderer

Renders nested object structures with proper grouping.

**Supported Schema Properties:**
- `properties` - Object property definitions
- `required` - Array of required property names
- `additionalProperties` - Whether additional properties are allowed

```tsx
// Schema example
{
  "type": "object",
  "title": "Address",
  "properties": {
    "street": { "type": "string", "title": "Street" },
    "city": { "type": "string", "title": "City" },
    "zipCode": { "type": "string", "title": "ZIP Code" }
  },
  "required": ["street", "city"]
}
```

## Hook APIs

### useSchemaParser()

Parses JSON Schema definitions into internal field configurations.

```tsx
interface SchemaParser {
  parseSchema(schema: JSONSchema7): ParsedSchema;
  extractValidationRules(property: JSONSchema7): ValidationRule[];
  inferFieldType(property: JSONSchema7): FieldType;
}

const schemaParser = useSchemaParser();
```

#### Methods

##### `parseSchema(schema: JSONSchema7): ParsedSchema`

Converts a JSON Schema into internal field configuration format.

```tsx
const parsedSchema = schemaParser.parseSchema({
  type: 'object',
  properties: {
    name: { type: 'string', title: 'Name' }
  }
});
```

##### `extractValidationRules(property: JSONSchema7): ValidationRule[]`

Extracts validation rules from a schema property.

```tsx
const rules = schemaParser.extractValidationRules({
  type: 'string',
  minLength: 3,
  maxLength: 50,
  pattern: '^[a-zA-Z]+$'
});
```

##### `inferFieldType(property: JSONSchema7): FieldType`

Determines the appropriate field type for a schema property.

```tsx
const fieldType = schemaParser.inferFieldType({
  type: 'string',
  format: 'email'
}); // Returns FieldType.EMAIL
```

### useValidationEngine()

Handles form validation with real-time feedback.

```tsx
interface ValidationEngine {
  validateField(value: any, rules: ValidationRule[]): ValidationResult;
  validateObject(data: any, schema: JSONSchema7): ValidationResult;
  generateErrorMessage(error: ValidationError): string;
}

const validator = useValidationEngine();
```

#### Methods

##### `validateField(value: any, rules: ValidationRule[]): ValidationResult`

Validates a single field value against validation rules.

```tsx
const result = validator.validateField('test@example.com', [
  { type: 'required' },
  { type: 'pattern', value: '^[^@]+@[^@]+\.[^@]+$' }
]);
```

##### `validateObject(data: any, schema: JSONSchema7): ValidationResult`

Validates an entire object against a JSON Schema.

```tsx
const result = validator.validateObject(
  { name: 'John', email: 'invalid-email' },
  schema
);
```

##### `generateErrorMessage(error: ValidationError): string`

Generates user-friendly error messages.

```tsx
const message = validator.generateErrorMessage({
  field: 'email',
  message: 'Invalid email format',
  code: 'format'
});
```

### useDataManager(initialData?)

Manages form state and data synchronization.

```tsx
interface DataManager {
  formState: FormState;
  fieldStates: Record<string, FieldState>;
  updateField: (fieldKey: string, value: any) => void;
  updateFieldError: (fieldKey: string, error?: string) => void;
  setFieldTouched: (fieldKey: string, touched: boolean) => void;
  setFieldFocused: (fieldKey: string, focused: boolean) => void;
  resetForm: () => void;
  setFormData: (data: any) => void;
  getFieldValue: (fieldKey: string) => any;
  setFieldValue: (fieldKey: string, value: any) => void;
  isFieldValid: (fieldKey: string) => boolean;
  validateForm: () => boolean;
  handleSchemaUpdate: (newSchema: JSONSchema7, parsedSchema: ParsedSchema) => void;
}

const dataManager = useDataManager({ name: 'Initial Name' });
```

#### Properties

##### `formState: FormState`

Current form state including data, errors, and validation status.

```tsx
const { data, errors, touched, isValid, isDirty } = dataManager.formState;
```

##### `fieldStates: Record<string, FieldState>`

Individual field states for fine-grained control.

```tsx
const nameFieldState = dataManager.fieldStates['name'];
// { value: 'John', error: undefined, touched: true, focused: false }
```

#### Methods

##### `updateField(fieldKey: string, value: any): void`

Updates a field's value and triggers validation.

```tsx
dataManager.updateField('email', 'user@example.com');
```

##### `resetForm(): void`

Resets the form to its initial state.

```tsx
dataManager.resetForm();
```

##### `validateForm(): boolean`

Validates the entire form and returns validation status.

```tsx
const isValid = dataManager.validateForm();
```

### useErrorHandler()

Provides error handling utilities for schema, validation, and render errors.

```tsx
const errorHandler = useErrorHandler();

const {
  handleSchemaError,
  handleValidationError,
  handleRenderError
} = errorHandler;
```

### useSchemaValidator(schema)

Provides validation utilities for a specific schema.

```tsx
const { validate, validateField } = useSchemaValidator(schema);

const result = validate(formData);
const fieldResult = validateField('email', 'test@example.com');
```

## Type Definitions

### Core Types

#### FieldType

Enumeration of supported field types.

```tsx
enum FieldType {
  STRING = 'string',
  NUMBER = 'number',
  INTEGER = 'integer',
  BOOLEAN = 'boolean',
  ARRAY = 'array',
  OBJECT = 'object',
  ENUM = 'enum',
  DATE = 'date',
  EMAIL = 'email',
  URL = 'url'
}
```

#### FieldConfig

Configuration object for form fields.

```tsx
interface FieldConfig {
  type: FieldType;
  key: string;
  label: string;
  description?: string;
  required: boolean;
  validationRules: ValidationRule[];
  uiHints: UIHints;
  children?: FieldConfig[];
  enumOptions?: any[];
}
```

#### ValidationRule

Defines validation constraints for fields.

```tsx
interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'minimum' | 'maximum' | 'custom';
  value?: any;
  message?: string;
}
```

#### ValidationResult

Result of validation operations.

```tsx
interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}
```

#### ValidationError

Detailed validation error information.

```tsx
interface ValidationError {
  field: string;
  message: string;
  code: string;
}
```

### State Management Types

#### FormState

Overall form state.

```tsx
interface FormState {
  data: Record<string, any>;
  errors: Record<string, string>;
  touched: Record<string, boolean>;
  isValid: boolean;
  isDirty: boolean;
}
```

#### FieldState

Individual field state.

```tsx
interface FieldState {
  value: any;
  error?: string;
  touched: boolean;
  focused: boolean;
}
```

### UI Types

#### UIHints

UI customization hints.

```tsx
interface UIHints {
  placeholder?: string;
  description?: string;
  className?: string;
  disabled?: boolean;
  readonly?: boolean;
}
```

#### LayoutConfig

Layout configuration options.

```tsx
interface LayoutConfig {
  columns?: number;
  spacing?: 'compact' | 'normal' | 'loose';
  grouping?: 'none' | 'fieldset' | 'card';
}
```

## Utility Functions

### Schema Utilities

```tsx
import { 
  isValidSchema,
  normalizeSchema,
  extractFieldPaths,
  mergeSchemas
} from '@json-schema-form/react-component/utils';

// Validate schema structure
const isValid = isValidSchema(schema);

// Normalize schema for processing
const normalized = normalizeSchema(schema);

// Extract all field paths from schema
const paths = extractFieldPaths(schema);

// Merge multiple schemas
const merged = mergeSchemas(baseSchema, extensionSchema);
```

### Validation Utilities

```tsx
import {
  validateEmail,
  validateUrl,
  validatePattern,
  formatValidationMessage
} from '@json-schema-form/react-component/utils';

// Built-in format validators
const isValidEmail = validateEmail('test@example.com');
const isValidUrl = validateUrl('https://example.com');

// Pattern validation
const matchesPattern = validatePattern('abc123', '^[a-z0-9]+$');

// Format error messages
const message = formatValidationMessage('email', 'format', 'Invalid email');
```

## Error Handling

### Error Boundary Components

#### ErrorBoundary

Catches and handles component-level errors.

```tsx
<ErrorBoundary fallback={CustomErrorComponent}>
  <JsonSchemaForm schema={schema} />
</ErrorBoundary>
```

#### FieldErrorBoundary

Handles errors specific to individual fields.

```tsx
<FieldErrorBoundary fieldKey="email" fallback={FieldErrorFallback}>
  <EmailField />
</FieldErrorBoundary>
```

### Error Types

#### SchemaError

Errors related to invalid or unsupported schemas.

```tsx
interface SchemaError extends Error {
  type: 'schema';
  schemaPath?: string;
}
```

#### RenderError

Errors that occur during field rendering.

```tsx
interface RenderError extends Error {
  type: 'render';
  fieldKey?: string;
}
```

### Recovery Actions

```tsx
interface RecoveryAction {
  type: 'fallback' | 'retry' | 'skip';
  component?: ComponentType<any>;
}
```

## Examples

### Basic Form

```tsx
import { JsonSchemaForm } from '@json-schema-form/react-component';

const schema = {
  type: 'object',
  title: 'Contact Form',
  properties: {
    name: { type: 'string', title: 'Name', minLength: 2 },
    email: { type: 'string', title: 'Email', format: 'email' },
    message: { type: 'string', title: 'Message', minLength: 10 }
  },
  required: ['name', 'email']
};

function ContactForm() {
  return (
    <JsonSchemaForm
      schema={schema}
      onSubmit={(data) => console.log('Submitted:', data)}
    />
  );
}
```

### Advanced Form with Hooks

```tsx
import { 
  JsonSchemaForm, 
  useDataManager, 
  useValidationEngine 
} from '@json-schema-form/react-component';

function AdvancedForm() {
  const dataManager = useDataManager();
  const validator = useValidationEngine();

  const handleCustomValidation = (data) => {
    const result = validator.validateObject(data, schema);
    if (!result.isValid) {
      console.log('Validation errors:', result.errors);
    }
  };

  return (
    <JsonSchemaForm
      schema={schema}
      onDataChange={(data, isValid) => {
        if (isValid) {
          handleCustomValidation(data);
        }
      }}
    />
  );
}
```

### Custom Field Renderer

```tsx
import { FieldRendererProps, StringFieldRenderer } from '@json-schema-form/react-component';

const CustomPasswordField: React.FC<FieldRendererProps> = (props) => {
  return (
    <div className="custom-password-field">
      <StringFieldRenderer
        {...props}
        type="password"
        className="password-input"
      />
      <div className="password-strength-indicator">
        {/* Custom password strength logic */}
      </div>
    </div>
  );
};
```

### Dynamic Schema Updates

```tsx
function DynamicSchemaForm() {
  const [schemaVersion, setSchemaVersion] = useState('v1');
  const [formData, setFormData] = useState({});

  const schemas = {
    v1: { /* basic schema */ },
    v2: { /* extended schema */ }
  };

  return (
    <div>
      <select 
        value={schemaVersion} 
        onChange={(e) => setSchemaVersion(e.target.value)}
      >
        <option value="v1">Basic Schema</option>
        <option value="v2">Extended Schema</option>
      </select>
      
      <JsonSchemaForm
        key={schemaVersion}
        schema={schemas[schemaVersion]}
        initialData={formData}
        onDataChange={(data) => setFormData(data)}
      />
    </div>
  );
}
```

---

For more examples and detailed usage patterns, see the [Examples Documentation](./examples/README.md).
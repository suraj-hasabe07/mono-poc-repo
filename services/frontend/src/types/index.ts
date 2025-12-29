import { JSONSchema7 } from 'json-schema'

// Field Type System
export enum FieldType {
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

// Validation Types
export interface ValidationRule {
  type: 'required' | 'minLength' | 'maxLength' | 'pattern' | 'minimum' | 'maximum' | 'custom'
  value?: any
  message?: string
}

export interface ValidationResult {
  isValid: boolean
  errors: ValidationError[]
}

export interface ValidationError {
  field: string
  message: string
  code: string
}

// UI and Layout Types
export interface UIHints {
  placeholder?: string
  description?: string
  className?: string
  disabled?: boolean
  readonly?: boolean
}

export interface LayoutConfig {
  columns?: number
  spacing?: 'compact' | 'normal' | 'loose'
  grouping?: 'none' | 'fieldset' | 'card'
}

// Field Configuration
export interface FieldConfig {
  type: FieldType
  key: string
  label: string
  description?: string
  required: boolean
  validationRules: ValidationRule[]
  uiHints: UIHints
  children?: FieldConfig[]
  enumOptions?: any[] // For enum fields
}

// Schema Processing
export interface ParsedSchema {
  fields: FieldConfig[]
  validationSchema: JSONSchema7
  uiLayout: LayoutConfig
}

// Form State Management
export interface FormState {
  data: Record<string, any>
  errors: Record<string, string>
  touched: Record<string, boolean>
  isValid: boolean
  isDirty: boolean
}

export interface FieldState {
  value: any
  error?: string
  touched: boolean
  focused: boolean
}

// Component Props
export interface JsonSchemaFormProps {
  schema: JSONSchema7
  initialData?: any
  onDataChange?: (data: any, isValid: boolean) => void
  onSubmit?: (data: any) => void
  className?: string
}

export interface FieldRendererProps {
  fieldConfig: FieldConfig
  value: any
  onChange: (value: any) => void
  onBlur?: () => void
  error?: string
  required?: boolean
}

// Hook Interfaces
export interface SchemaParser {
  parseSchema(schema: JSONSchema7): ParsedSchema
  extractValidationRules(property: JSONSchema7): ValidationRule[]
  inferFieldType(property: JSONSchema7): FieldType
}

export interface ValidationEngine {
  validateField(value: any, rules: ValidationRule[]): ValidationResult
  validateObject(data: any, schema: JSONSchema7): ValidationResult
  generateErrorMessage(error: ValidationError): string
  validateFieldDebounced?: (
    fieldKey: string,
    value: any,
    rules: ValidationRule[],
    callback: (result: ValidationResult) => void,
    delay?: number
  ) => void
}

export interface DataManager {
  formState: FormState
  fieldStates: Record<string, FieldState>
  updateField: (fieldKey: string, value: any) => void
  updateFieldError: (fieldKey: string, error?: string) => void
  setFieldTouched: (fieldKey: string, touched: boolean) => void
  setFieldFocused: (fieldKey: string, focused: boolean) => void
  resetForm: () => void
  setFormData: (data: any) => void
  getFieldValue: (fieldKey: string) => any
  setFieldValue: (fieldKey: string, value: any) => void
  isFieldValid: (fieldKey: string) => boolean
  validateForm: () => boolean
  handleSchemaUpdate: (newSchema: JSONSchema7, parsedSchema: ParsedSchema) => void
}

// Error Handling Types
export interface SchemaError extends Error {
  type: 'schema'
  schemaPath?: string
}

export interface RenderError extends Error {
  type: 'render'
  fieldKey?: string
}

export interface RecoveryAction {
  type: 'fallback' | 'retry' | 'skip'
  component?: React.ComponentType<any>
}

export interface UserFeedback {
  message: string
  severity: 'error' | 'warning' | 'info'
  field?: string
}
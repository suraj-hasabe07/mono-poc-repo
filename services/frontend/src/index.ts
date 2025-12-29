// Main JSON Schema Form Component Library
// This is the primary entry point for the library

// Main Components
export { JsonSchemaForm } from './components/JsonSchemaForm'

// Field Renderer Components (for custom implementations)
export { StringFieldRenderer } from './components/StringFieldRenderer'
export { NumberFieldRenderer } from './components/NumberFieldRenderer'
export { BooleanFieldRenderer } from './components/BooleanFieldRenderer'
export { EnumFieldRenderer } from './components/EnumFieldRenderer'
export { ArrayFieldRenderer } from './components/ArrayFieldRenderer'
export { ObjectFieldRenderer } from './components/ObjectFieldRenderer'

// Error Handling Components
export { ErrorBoundary, FieldErrorBoundary } from './components/ErrorBoundary'
export { FallbackFieldRenderer, MinimalFallbackRenderer } from './components/FallbackFieldRenderer'

// Hooks (for advanced usage)
export { useSchemaParser } from './hooks/useSchemaParser'
export { useValidationEngine } from './hooks/useValidationEngine'
export { useDataManager } from './hooks/useDataManager'
export { useErrorHandler, useSchemaValidator } from './hooks/useErrorHandler'

// Utility Functions
export * from './utils'

// Type Definitions
export type {
  // Core Types
  JsonSchemaFormProps,
  FieldRendererProps,
  FieldConfig,
  ParsedSchema,
  
  // Validation Types
  ValidationRule,
  ValidationResult,
  ValidationError,
  
  // State Management Types
  FormState,
  FieldState,
  
  // UI Types
  UIHints,
  LayoutConfig,
  
  // Hook Interface Types
  SchemaParser,
  ValidationEngine,
  DataManager,
  
  // Error Types
  SchemaError,
  RenderError,
  RecoveryAction,
  UserFeedback
} from './types'

// Re-export FieldType enum
export { FieldType } from './types'

// Version information
export const VERSION = '1.0.0'

// Library metadata
export const LIBRARY_INFO = {
  name: 'JSON Schema Form Component',
  version: VERSION,
  description: 'Dynamic form generation from JSON Schema definitions with real-time validation',
  author: 'JSON Schema Form Team',
  license: 'MIT',
  repository: 'https://github.com/json-schema-form/react-component',
  documentation: 'https://json-schema-form.github.io/react-component'
} as const
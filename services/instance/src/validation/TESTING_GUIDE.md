# Validation System Testing Guide

This guide shows you how to run and check validations using the validation system.

## Quick Start

### 1. Run the Examples

```bash
# Run all validation examples
npx tsx src/validation/examples/run-examples.ts

# Or run specific tests
npx vitest run src/validation/
```

### 2. Basic Validation Setup

```typescript
import { ValidationEngine } from './engine/ValidationEngine';
import { InMemoryRuleRepository } from './rules/RuleRepository';
import { createDefaultRegistry } from './validators/createDefaultRegistry';

// Set up the validation system
const ruleRepository = new InMemoryRuleRepository();
const validatorRegistry = createDefaultRegistry();
const engine = new ValidationEngine(ruleRepository, validatorRegistry);
```

## Types of Validation

### 1. Built-in Validators

The system includes several built-in validators:

- **required**: Checks that a value is not null or undefined
- **type**: Validates primitive types (string, number, boolean, etc.)
- **range**: Validates numeric ranges (min/max)
- **pattern**: Validates string patterns using regex
- **length**: Validates string/array length (min/max)

```typescript
// Example: Email validation rule
const emailRule = await ruleRepository.create({
  name: 'Email Validation',
  enabled: true,
  priority: 1,
  severity: 'error',
  targetProperties: ['email'],
  validator: {
    type: 'built-in',
    name: 'pattern',
    params: { pattern: '^[^@]+@[^@]+\\.[^@]+$' }
  },
  errorMessage: 'Please provide a valid email address',
  createdAt: new Date(),
  updatedAt: new Date()
});
```

### 2. Custom Expression Validators

Use JavaScript expressions for complex validation logic:

```typescript
// Example: Password strength validation
const passwordRule = await ruleRepository.create({
  name: 'Password Strength',
  enabled: true,
  priority: 1,
  severity: 'error',
  targetProperties: ['password'],
  validator: {
    type: 'custom',
    expression: 'instance.password && instance.password.length >= 8 && /[A-Z]/.test(instance.password)'
  },
  errorMessage: 'Password must be at least 8 characters with uppercase letter',
  createdAt: new Date(),
  updatedAt: new Date()
});
```

### 3. State Transition Validation

Validate state changes using state machine rules:

```typescript
// Register state machine rule
engine.registerStateMachineRule({
  id: 'workflow',
  name: 'Document Workflow',
  enabled: true,
  priority: 1,
  severity: 'error',
  transitions: [
    { from: 'draft', to: 'review' },
    { from: 'review', to: 'approved', condition: 'instance.score >= 80' },
    { from: 'review', to: 'rejected', condition: 'instance.score < 80' }
  ],
  createdAt: new Date(),
  updatedAt: new Date()
});

// Validate state transition
const result = await engine.validateStateTransition('review', 'approved', context);
```

## Running Validations

### 1. Full Instance Validation

```typescript
const context = {
  operation: 'create',
  instance: {
    name: 'John Doe',
    email: 'john@example.com',
    age: 30
  }
};

const result = await engine.validate(context);

console.log('Validation result:', {
  valid: result.valid,
  errors: result.errors,
  warnings: result.warnings,
  executedRules: result.executedRules
});
```

### 2. Property-Specific Validation

```typescript
const propertyResult = await engine.validateProperty(
  'email', 
  'invalid-email', 
  context
);

console.log('Property validation:', {
  valid: propertyResult.valid,
  errors: propertyResult.errors
});
```

### 3. State Transition Validation

```typescript
const transitionResult = await engine.validateStateTransition(
  'draft',    // from state
  'review',   // to state
  context
);

console.log('Transition validation:', {
  valid: transitionResult.valid,
  errors: transitionResult.errors,
  validTargetStates: transitionResult.validTargetStates
});
```

## Understanding Results

### ValidationResult Structure

```typescript
interface ValidationResult {
  valid: boolean;              // Overall validation status
  errors: ValidationError[];   // Blocking errors
  warnings: ValidationWarning[]; // Non-blocking warnings
  executedRules: string[];     // IDs of rules that were executed
}
```

### Error/Warning Structure

```typescript
interface ValidationError {
  ruleId: string;      // Unique rule identifier
  ruleName: string;    // Human-readable rule name
  propertyPath: string; // Path to the failing property
  message: string;     // Formatted error message
  code: string;        // Machine-readable error code
  severity: 'error';   // Severity level
}
```

## Error Message Templates

Use template variables in error messages:

```typescript
errorMessage: 'Field ${propertyPath} failed validation for ${operation} operation'
```

Available variables:
- `${propertyPath}` - Path to the property
- `${ruleName}` - Name of the validation rule
- `${ruleId}` - ID of the validation rule
- `${operation}` - Current operation (create, update, etc.)
- `${value}` - The actual property value
- Any instance properties (e.g., `${instance.name}`)
- Validator parameters (e.g., `${min}`, `${max}`)

## Testing Commands

### Run All Validation Tests

```bash
# Run all tests
npx vitest run src/validation/

# Run specific test files
npx vitest run src/validation/engine/ValidationEngine.test.ts
npx vitest run src/validation/errors/ErrorMessageFormatter.test.ts

# Run tests in watch mode
npx vitest src/validation/
```

### Run Examples

```bash
# Run the comprehensive examples
npx tsx src/validation/examples/run-examples.ts
```

### Check for Compilation Errors

```bash
# TypeScript compilation check
npx tsc --noEmit

# Or check specific files
npx tsc --noEmit src/validation/engine/ValidationEngine.ts
```

## Common Use Cases

### 1. Form Validation

```typescript
// Create rules for form fields
const rules = [
  { name: 'Name Required', targetProperties: ['name'], validator: { type: 'built-in', name: 'required' }},
  { name: 'Email Format', targetProperties: ['email'], validator: { type: 'built-in', name: 'pattern', params: { pattern: emailRegex }}},
  { name: 'Age Range', targetProperties: ['age'], validator: { type: 'built-in', name: 'range', params: { min: 18, max: 100 }}}
];

// Validate form data
const formData = { name: 'John', email: 'john@example.com', age: 25 };
const result = await engine.validate({ operation: 'create', instance: formData });
```

### 2. API Request Validation

```typescript
// Validate incoming API requests
app.post('/api/users', async (req, res) => {
  const result = await engine.validate({
    operation: 'create',
    instance: req.body
  });

  if (!result.valid) {
    return res.status(400).json({
      error: 'Validation failed',
      details: result.errors
    });
  }

  // Process valid request...
});
```

### 3. Workflow State Management

```typescript
// Validate document workflow transitions
const canTransition = await engine.validateStateTransition(
  currentState,
  targetState,
  { operation: 'state_transition', instance: document }
);

if (!canTransition.valid) {
  console.log('Invalid transition. Valid states:', canTransition.validTargetStates);
}
```

## Debugging Tips

1. **Check Rule Execution**: Use `result.executedRules` to see which rules ran
2. **Inspect Error Codes**: Use machine-readable codes for programmatic handling
3. **Template Variables**: Check error messages for proper variable interpolation
4. **Rule Priority**: Lower priority numbers execute first
5. **Severity Levels**: Errors block operations, warnings don't

## Performance Considerations

- Rules are cached and executed in priority order
- Use incremental validation for updates (only modified properties)
- State transition validation runs before regular validation
- Expression evaluation is sandboxed and has timeouts
- Consider rule complexity for large datasets
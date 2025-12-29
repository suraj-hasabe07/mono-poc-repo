# Design Document

## Overview

The dynamic server-side validation system provides a flexible, extensible framework for validating instance data within the Instance Management Service. The design follows a rule-based architecture where validation logic is defined declaratively and executed by a validation engine at runtime.

The system consists of three main layers:
1. **Rule Management Layer** - Handles CRUD operations for validation rules and their lifecycle
2. **Validation Engine Layer** - Executes validation rules against instance data and produces validation results
3. **Integration Layer** - Integrates validation into instance lifecycle operations (create, update, state transitions)

Key design principles:
- **Declarative over imperative**: Rules are defined as data, not code
- **Composability**: Complex validations are built from simple, reusable validators
- **Performance**: Validation executes efficiently with minimal overhead
- **Security**: Custom expressions run in a sandboxed environment
- **Extensibility**: New validator types can be added without modifying core engine

## Architecture

### High-Level Architecture

```mermaid
graph TB
    API[Instance Management API] --> Middleware[Validation Middleware]
    Middleware --> Engine[Validation Engine]
    Engine --> RuleStore[Rule Store]
    Engine --> Validators[Validator Registry]
    Validators --> BuiltIn[Built-in Validators]
    Validators --> Custom[Custom Expression Evaluator]
    Engine --> Results[Validation Results]
    Results --> API
    Admin[Admin API] --> RuleManager[Rule Manager]
    RuleManager --> RuleStore
```

### Component Interaction Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Middleware
    participant Engine
    participant RuleStore
    participant Validators
    
    Client->>API: Create/Update Instance
    API->>Middleware: Validate Request
    Middleware->>Engine: Execute Validation
    Engine->>RuleStore: Get Applicable Rules
    RuleStore-->>Engine: Return Rules
    loop For Each Rule
        Engine->>Validators: Execute Validator
        Validators-->>Engine: Validation Result
    end
    Engine-->>Middleware: Aggregated Results
    alt Validation Failed
        Middleware-->>Client: 400 Bad Request + Errors
    else Validation Passed
        Middleware->>API: Continue Processing
        API-->>Client: 200 OK
    end
```

## Components and Interfaces

### 1. Validation Rule Model

Represents a validation rule definition.

```typescript
interface ValidationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  priority: number;
  severity: 'error' | 'warning';
  targetProperties: string[];
  conditions?: ValidationCondition;
  validator: ValidatorDefinition;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

interface ValidationCondition {
  type: 'expression' | 'operation' | 'state';
  expression?: string;
  operations?: ('create' | 'update' | 'delete' | 'state_transition')[];
  states?: string[];
}

interface ValidatorDefinition {
  type: 'built-in' | 'custom';
  name?: string; // For built-in validators
  expression?: string; // For custom validators
  params?: Record<string, unknown>;
}
```

### 2. Validation Engine

Core component that executes validation rules.

```typescript
interface ValidationEngine {
  /**
   * Validates instance data against applicable rules
   */
  validate(context: ValidationContext): Promise<ValidationResult>;
  
  /**
   * Validates a specific property
   */
  validateProperty(
    propertyPath: string,
    value: unknown,
    context: ValidationContext
  ): Promise<PropertyValidationResult>;
  
  /**
   * Validates a state transition
   */
  validateStateTransition(
    fromState: string,
    toState: string,
    context: ValidationContext
  ): Promise<ValidationResult>;
}

interface ValidationContext {
  operation: 'create' | 'update' | 'delete' | 'state_transition';
  instance: Record<string, unknown>;
  originalInstance?: Record<string, unknown>; // For updates
  modifiedProperties?: string[]; // For updates
  currentState?: string;
  targetState?: string;
  metadata?: Record<string, unknown>;
}

interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  executedRules: string[]; // Rule IDs
}

interface ValidationError {
  ruleId: string;
  ruleName: string;
  propertyPath: string;
  message: string;
  code: string;
  severity: 'error';
}

interface ValidationWarning {
  ruleId: string;
  ruleName: string;
  propertyPath: string;
  message: string;
  code: string;
  severity: 'warning';
}

interface PropertyValidationResult {
  valid: boolean;
  errors: ValidationError[];
}
```

### 3. Rule Manager

Manages validation rule lifecycle.

```typescript
interface RuleManager {
  /**
   * Creates a new validation rule
   */
  createRule(rule: Omit<ValidationRule, 'id' | 'createdAt' | 'updatedAt'>): Promise<ValidationRule>;
  
  /**
   * Updates an existing rule
   */
  updateRule(id: string, updates: Partial<ValidationRule>): Promise<ValidationRule>;
  
  /**
   * Deletes a rule
   */
  deleteRule(id: string): Promise<void>;
  
  /**
   * Gets a rule by ID
   */
  getRule(id: string): Promise<ValidationRule | null>;
  
  /**
   * Lists all rules with optional filtering
   */
  listRules(filter?: RuleFilter): Promise<ValidationRule[]>;
  
  /**
   * Enables or disables a rule
   */
  setRuleStatus(id: string, enabled: boolean): Promise<void>;
  
  /**
   * Validates rule definition for correctness
   */
  validateRuleDefinition(rule: Partial<ValidationRule>): Promise<RuleValidationResult>;
}

interface RuleFilter {
  enabled?: boolean;
  severity?: 'error' | 'warning';
  targetProperty?: string;
}

interface RuleValidationResult {
  valid: boolean;
  errors: string[];
}
```

### 4. Validator Registry

Registry of built-in and custom validators.

```typescript
interface ValidatorRegistry {
  /**
   * Registers a built-in validator
   */
  registerValidator(name: string, validator: Validator): void;
  
  /**
   * Gets a validator by name
   */
  getValidator(name: string): Validator | undefined;
  
  /**
   * Lists all registered validators
   */
  listValidators(): string[];
}

interface Validator {
  name: string;
  description: string;
  
  /**
   * Executes the validation logic
   */
  validate(value: unknown, params: Record<string, unknown>, context: ValidationContext): ValidatorResult;
}

interface ValidatorResult {
  valid: boolean;
  message?: string;
  code?: string;
}
```

### 5. Expression Evaluator

Safely evaluates custom JavaScript expressions.

```typescript
interface ExpressionEvaluator {
  /**
   * Evaluates an expression in a sandboxed environment
   */
  evaluate(
    expression: string,
    context: ExpressionContext
  ): Promise<boolean>;
  
  /**
   * Validates expression syntax
   */
  validateSyntax(expression: string): SyntaxValidationResult;
}

interface ExpressionContext {
  instance: Record<string, unknown>;
  originalInstance?: Record<string, unknown>;
  operation: string;
  state?: string;
  utils: ExpressionUtils;
}

interface ExpressionUtils {
  // Utility functions available in expressions
  isEmpty(value: unknown): boolean;
  isEmail(value: string): boolean;
  isUrl(value: string): boolean;
  matches(value: string, pattern: RegExp): boolean;
  inRange(value: number, min: number, max: number): boolean;
}

interface SyntaxValidationResult {
  valid: boolean;
  errors: string[];
}
```

### 6. Validation Middleware

Integrates validation into API request handling.

```typescript
interface ValidationMiddleware {
  /**
   * Middleware function for Express/Next.js API routes
   */
  validateRequest(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void>;
}
```

## Data Models

### Rule Storage Schema

Validation rules are stored in a database table with the following schema:

```typescript
interface RuleStorageModel {
  id: string; // UUID
  name: string;
  description: string | null;
  enabled: boolean;
  priority: number;
  severity: 'error' | 'warning';
  target_properties: string[]; // JSON array
  conditions: object | null; // JSON object
  validator: object; // JSON object
  error_message: string | null;
  metadata: object | null; // JSON object
  created_at: Date;
  updated_at: Date;
}
```

### Validation Result Cache

For performance optimization, validation results can be cached:

```typescript
interface ValidationCache {
  key: string; // Hash of instance data + rule versions
  result: ValidationResult;
  expiresAt: Date;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*


### Property 1: Rule persistence with unique identifiers
*For any* validation rule that is successfully created, the rule should be stored with a unique identifier and retrievable by that identifier.
**Validates: Requirements 1.1**

### Property 2: Schema property validation
*For any* validation rule that references instance properties, the rule creation should succeed only if all referenced properties exist in the instance schema.
**Validates: Requirements 1.2**

### Property 3: Invalid rule rejection
*For any* validation rule with invalid syntax or structure, the rule creation should fail and return a descriptive error message.
**Validates: Requirements 1.3**

### Property 4: Priority-based execution order
*For any* set of validation rules targeting the same property, when validation executes, the rules should run in ascending priority order.
**Validates: Requirements 1.4**

### Property 5: Custom error message propagation
*For any* validation rule with a custom error message that fails validation, the returned error should contain the custom message.
**Validates: Requirements 1.5**

### Property 6: Validation before persistence
*For any* instance creation or update operation, all applicable validation rules should execute and complete before any data is persisted to storage.
**Validates: Requirements 2.1**

### Property 7: Incremental validation on updates
*For any* instance update operation, only the validation rules applicable to the modified properties should execute.
**Validates: Requirements 2.2**

### Property 8: Operation rejection on validation failure
*For any* operation where at least one error-severity validation rule fails, the operation should be rejected and all validation errors (both errors and warnings) should be returned.
**Validates: Requirements 2.3**

### Property 9: Operation success on validation pass
*For any* operation where all error-severity validation rules pass, the operation should be allowed to proceed regardless of warning-level failures.
**Validates: Requirements 2.4, 4.4**

### Property 10: Sandboxed expression evaluation
*For any* validation rule with a custom JavaScript expression, the expression should execute in a sandboxed environment without access to system APIs, file system, or network.
**Validates: Requirements 3.1**

### Property 11: Expression context availability
*For any* custom expression evaluation, the expression should have access to instance properties, original instance (for updates), operation type, and utility functions, and boolean return values should be interpreted as true=valid, false=invalid.
**Validates: Requirements 3.2, 3.4**

### Property 12: Expression error handling
*For any* custom expression that throws an error or accesses undefined properties during evaluation, the validation should treat it as a failure and log the error without crashing.
**Validates: Requirements 3.3, 3.5**

### Property 13: Severity-based blocking behavior
*For any* validation rule with severity "error" that fails, the operation should be blocked; for any rule with severity "warning" that fails, the operation should proceed with the warning included in the response.
**Validates: Requirements 4.1, 4.2**

### Property 14: Severity grouping in results
*For any* validation execution with multiple failures, the results should group errors and warnings separately by severity.
**Validates: Requirements 4.3**

### Property 15: Default severity assignment
*For any* validation rule created without an explicit severity value, the rule should default to "error" severity.
**Validates: Requirements 4.5**

### Property 16: State transition validation
*For any* instance state change request, the transition should be validated against defined state machine rules before the state change is applied.
**Validates: Requirements 5.1**

### Property 17: Invalid transition feedback
*For any* invalid state transition request, the error response should include the list of valid target states from the current state.
**Validates: Requirements 5.2**

### Property 18: Conditional state transition evaluation
*For any* state transition rule with conditions, the conditions should be evaluated using the current instance property values.
**Validates: Requirements 5.3**

### Property 19: State context in transition validation
*For any* state transition validation, both the current state and target state should be available to all validation rules.
**Validates: Requirements 5.4**

### Property 20: Permissive default for state transitions
*For any* state transition request when no state transition rules are defined, all transitions should be allowed.
**Validates: Requirements 5.5**

### Property 21: Rule status toggle behavior
*For any* validation rule, when disabled, it should not execute during validation; when enabled, it should execute; and the rule definition should remain in storage regardless of status.
**Validates: Requirements 6.1, 6.2, 6.5**

### Property 22: Rule status query accuracy
*For any* query for validation rules, the returned rules should reflect their current enabled/disabled status.
**Validates: Requirements 6.4**

### Property 23: Multi-property context access
*For any* validation rule that references multiple properties, all referenced property values should be accessible during rule evaluation.
**Validates: Requirements 7.1**

### Property 24: Dependency-ordered execution
*For any* set of validation rules with dependencies between them, the rules should execute in dependency order (dependencies before dependents).
**Validates: Requirements 7.2**

### Property 25: Null handling per specification
*For any* validation rule where a dependent field is missing or null, the validation behavior should follow the rule's specification for null handling.
**Validates: Requirements 7.3**

### Property 26: Dependency-triggered revalidation
*For any* property change during validation, all rules that depend on that property should be re-evaluated.
**Validates: Requirements 7.4**

### Property 27: Circular dependency detection
*For any* set of validation rules that would create circular dependencies, the rule creation should fail with an error identifying the cycle.
**Validates: Requirements 7.5**

### Property 28: Complete error information
*For any* validation failure, the error should include the rule identifier, property path, error description, human-readable message, and machine-readable error code.
**Validates: Requirements 8.1, 8.3, 8.5**

### Property 29: Structured error aggregation
*For any* validation execution with multiple failures, all errors should be returned in a consistent structured format.
**Validates: Requirements 8.2**

### Property 30: Error message template interpolation
*For any* validation rule with a custom error message template, property values should be interpolated into the template when generating error messages.
**Validates: Requirements 8.4**

### Property 31: Nested property path resolution
*For any* instance with nested objects or arrays, validation rules should support dot notation for property paths, and errors should include the full path including array indices.
**Validates: Requirements 9.1, 9.4**

### Property 32: Array element validation
*For any* instance property that is an array, each element should be validated against applicable rules, and errors should include the array index.
**Validates: Requirements 9.2, 9.3**

### Property 33: Array constraint validation
*For any* array property with min/max length or element type constraints, the validation should enforce these constraints.
**Validates: Requirements 9.5**

### Property 34: Built-in validator parameter application
*For any* built-in validator (required, type, range, pattern, length) used with parameters, the validator should apply the parameters correctly and return appropriate error messages on failure.
**Validates: Requirements 10.2, 10.3**

### Property 35: Multiple validator execution
*For any* property with multiple validators (built-in or custom), all validators should execute and all failures should be returned.
**Validates: Requirements 10.4, 10.5**

## Error Handling

### Error Categories

1. **Validation Errors** - Data fails validation rules
   - HTTP Status: 400 Bad Request
   - Response includes all validation errors and warnings

2. **Rule Definition Errors** - Invalid rule syntax or structure
   - HTTP Status: 400 Bad Request
   - Response includes specific syntax errors

3. **System Errors** - Internal failures (database, expression evaluation crashes)
   - HTTP Status: 500 Internal Server Error
   - Response includes generic error message, details logged

4. **Not Found Errors** - Rule or instance not found
   - HTTP Status: 404 Not Found

### Error Response Format

```typescript
interface ErrorResponse {
  error: {
    code: string;
    message: string;
    details?: ValidationResult | RuleValidationResult | object;
  };
}
```

### Error Handling Strategies

1. **Expression Evaluation Errors**
   - Catch all exceptions during expression evaluation
   - Log full stack trace for debugging
   - Return validation failure with sanitized error message
   - Never expose internal system details to clients

2. **Database Errors**
   - Retry transient failures (connection issues) up to 3 times
   - Log all database errors with context
   - Return generic error message to client
   - Maintain data consistency with transactions

3. **Circular Dependency Detection**
   - Build dependency graph during rule creation
   - Use depth-first search to detect cycles
   - Reject rule creation if cycle detected
   - Return error with cycle path

4. **Schema Validation Errors**
   - Validate property references against schema before saving rule
   - Return clear error identifying non-existent properties
   - Suggest similar property names if available

## Testing Strategy

### Unit Testing

Unit tests will verify individual components in isolation:

1. **Validator Tests**
   - Test each built-in validator with valid and invalid inputs
   - Test parameter handling for parameterized validators
   - Test error message generation

2. **Expression Evaluator Tests**
   - Test syntax validation
   - Test sandbox security (attempt to access forbidden APIs)
   - Test context variable availability
   - Test error handling for malformed expressions

3. **Rule Manager Tests**
   - Test CRUD operations for rules
   - Test rule definition validation
   - Test enable/disable functionality
   - Test rule querying and filtering

4. **Validation Engine Tests**
   - Test rule execution with various rule types
   - Test priority ordering
   - Test severity handling
   - Test result aggregation

### Property-Based Testing

Property-based tests will verify universal properties across many randomly generated inputs using **fast-check** library for TypeScript/JavaScript. Each property test will run a minimum of 100 iterations.

1. **Rule Persistence Properties**
   - Generate random valid rule definitions
   - Verify each created rule has unique ID and is retrievable
   - Verify rule updates preserve ID
   - **Validates: Property 1**

2. **Schema Validation Properties**
   - Generate random schemas and rule definitions
   - Verify rules referencing non-existent properties are rejected
   - Verify rules referencing existing properties are accepted
   - **Validates: Property 2**

3. **Priority Ordering Properties**
   - Generate random sets of rules with different priorities
   - Verify execution order matches priority order
   - **Validates: Property 4**

4. **Severity Handling Properties**
   - Generate random rule sets with mixed severities
   - Verify error-severity failures block operations
   - Verify warning-severity failures allow operations
   - Verify results are grouped by severity
   - **Validates: Properties 13, 14**

5. **Expression Evaluation Properties**
   - Generate random valid expressions
   - Verify expressions have access to context variables
   - Verify boolean return values are interpreted correctly
   - Generate expressions that throw errors
   - Verify errors are handled gracefully
   - **Validates: Properties 11, 12**

6. **Nested Path Resolution Properties**
   - Generate random nested object structures
   - Verify dot notation resolves correctly
   - Verify error paths are complete
   - **Validates: Property 31**

7. **Array Validation Properties**
   - Generate random arrays with various element types
   - Verify each element is validated
   - Verify array indices appear in errors
   - **Validates: Property 32**

8. **Dependency Ordering Properties**
   - Generate random rule sets with dependencies
   - Verify execution follows dependency order
   - Generate circular dependencies
   - Verify cycles are detected and rejected
   - **Validates: Properties 24, 27**

9. **Error Structure Properties**
   - Generate random validation failures
   - Verify all required error fields are present
   - Verify error format is consistent
   - **Validates: Properties 28, 29**

10. **Multi-Validator Properties**
    - Generate random properties with multiple validators
    - Verify all validators execute
    - Verify all failures are returned
    - **Validates: Property 35**

### Integration Testing

Integration tests will verify component interactions:

1. **End-to-End Validation Flow**
   - Create instance with validation rules
   - Verify validation executes before persistence
   - Verify failed validation prevents persistence
   - Verify successful validation allows persistence

2. **Rule Lifecycle Integration**
   - Create, update, enable, disable, delete rules
   - Verify changes take effect in validation
   - Verify rule status changes don't require restart

3. **State Transition Integration**
   - Define state machine with transition rules
   - Test valid and invalid transitions
   - Verify conditional transitions work correctly

4. **API Integration**
   - Test validation middleware integration
   - Test error response formatting
   - Test performance under load

### Test Data Generators

For property-based testing, we'll create generators for:

```typescript
// Generator for valid rule definitions
const validRuleGenerator = fc.record({
  name: fc.string({ minLength: 1, maxLength: 100 }),
  enabled: fc.boolean(),
  priority: fc.integer({ min: 0, max: 1000 }),
  severity: fc.constantFrom('error', 'warning'),
  targetProperties: fc.array(fc.string(), { minLength: 1 }),
  validator: fc.oneof(
    builtInValidatorGenerator,
    customExpressionValidatorGenerator
  )
});

// Generator for instance data
const instanceDataGenerator = (schema: Schema) => {
  // Generate data matching schema
};

// Generator for validation contexts
const validationContextGenerator = fc.record({
  operation: fc.constantFrom('create', 'update', 'delete', 'state_transition'),
  instance: instanceDataGenerator,
  // ... other context fields
});
```

## Implementation Notes

### Performance Considerations

1. **Rule Caching**
   - Cache compiled rules in memory
   - Invalidate cache on rule updates
   - Use LRU eviction for large rule sets

2. **Parallel Validation**
   - Execute independent rules in parallel
   - Use dependency graph to identify parallelizable rules
   - Limit concurrency to prevent resource exhaustion

3. **Incremental Validation**
   - For updates, only validate changed properties
   - Track property dependencies to minimize re-validation
   - Cache validation results when possible

4. **Expression Compilation**
   - Pre-compile expressions to bytecode
   - Cache compiled expressions
   - Use fast evaluation engine (e.g., vm2 or isolated-vm)

### Security Considerations

1. **Expression Sandbox**
   - Use isolated-vm or vm2 for secure sandboxing
   - Whitelist allowed utility functions
   - Set execution timeout (e.g., 100ms per expression)
   - Limit memory usage per expression

2. **Input Validation**
   - Validate all rule definitions before storage
   - Sanitize error messages to prevent injection
   - Validate property paths to prevent traversal attacks

3. **Access Control**
   - Require admin privileges for rule management
   - Audit log all rule changes
   - Rate limit rule creation/updates

### Extensibility Points

1. **Custom Validators**
   - Plugin system for registering new validators
   - Validators implement standard interface
   - Validators can be async

2. **Custom Expression Functions**
   - Allow registering utility functions for expressions
   - Functions must be pure and safe
   - Functions can be domain-specific

3. **Validation Hooks**
   - Pre-validation hooks (e.g., data normalization)
   - Post-validation hooks (e.g., logging, metrics)
   - Hooks can modify context but not results

4. **Storage Backends**
   - Abstract storage interface
   - Support multiple backends (PostgreSQL, MongoDB, etc.)
   - Allow custom storage implementations

## API Design

### Rule Management Endpoints

```typescript
// Create a validation rule
POST /api/validation/rules
Body: Omit<ValidationRule, 'id' | 'createdAt' | 'updatedAt'>
Response: ValidationRule

// Update a validation rule
PATCH /api/validation/rules/:id
Body: Partial<ValidationRule>
Response: ValidationRule

// Delete a validation rule
DELETE /api/validation/rules/:id
Response: 204 No Content

// Get a validation rule
GET /api/validation/rules/:id
Response: ValidationRule

// List validation rules
GET /api/validation/rules?enabled=true&severity=error&targetProperty=email
Response: ValidationRule[]

// Enable/disable a rule
PATCH /api/validation/rules/:id/status
Body: { enabled: boolean }
Response: ValidationRule

// Validate a rule definition
POST /api/validation/rules/validate
Body: Partial<ValidationRule>
Response: RuleValidationResult
```

### Validation Endpoints

```typescript
// Validate instance data (without persisting)
POST /api/validation/validate
Body: {
  operation: 'create' | 'update' | 'delete' | 'state_transition',
  instance: Record<string, unknown>,
  originalInstance?: Record<string, unknown>,
  currentState?: string,
  targetState?: string
}
Response: ValidationResult

// Instance operations with automatic validation
POST /api/instances
Body: InstanceData
Response: Instance | ErrorResponse (with ValidationResult)

PATCH /api/instances/:id
Body: Partial<InstanceData>
Response: Instance | ErrorResponse (with ValidationResult)

PATCH /api/instances/:id/state
Body: { state: string }
Response: Instance | ErrorResponse (with ValidationResult)
```

## Deployment Considerations

1. **Database Migrations**
   - Create validation_rules table
   - Add indexes on enabled, priority, target_properties
   - Consider partitioning for large rule sets

2. **Configuration**
   - Expression evaluation timeout (default: 100ms)
   - Max rules per property (default: 50)
   - Cache size (default: 1000 rules)
   - Parallel execution limit (default: 10)

3. **Monitoring**
   - Track validation execution time
   - Monitor rule execution frequency
   - Alert on high failure rates
   - Track expression evaluation errors

4. **Backward Compatibility**
   - Version rule definitions
   - Support migration of old rule formats
   - Deprecation warnings for old features

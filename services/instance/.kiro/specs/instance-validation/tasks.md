# Implementation Plan

- [x] 1. Set up project structure and dependencies
  - Install required dependencies: fast-check for property-based testing, isolated-vm for expression sandboxing
  - Create directory structure: src/validation/{engine, rules, validators, expressions, middleware}
  - Set up TypeScript configuration for validation module
  - _Requirements: All_

- [x] 2. Implement core data models and types
  - Create TypeScript interfaces for ValidationRule, ValidationContext, ValidationResult, ValidationError, ValidationWarning
  - Create interfaces for ValidatorDefinition, ValidationCondition, RuleFilter
  - Create types for ExpressionContext, ExpressionUtils, ValidatorResult
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 8.1, 8.2, 8.3, 8.5_

- [x] 2.1 Write property test for data model serialization
  - **Property 1: Rule persistence with unique identifiers**
  - **Validates: Requirements 1.1**

- [x] 3. Implement Rule Storage layer
  - Create database schema for validation_rules table with indexes
  - Implement RuleRepository with CRUD operations
  - Add rule versioning and audit logging
  - Implement rule caching with LRU eviction
  - _Requirements: 1.1, 6.4, 6.5_

- [x] 3.1 Write property test for rule persistence
  - **Property 1: Rule persistence with unique identifiers**
  - **Validates: Requirements 1.1**

- [x] 3.2 Write property test for rule status queries
  - **Property 22: Rule status query accuracy**
  - **Validates: Requirements 6.4**

- [x] 4. Implement Built-in Validator Registry
  - Create Validator interface and ValidatorRegistry class
  - Implement required validator (checks non-null/non-undefined)
  - Implement type validator (checks primitive types and custom types)
  - Implement range validator (min/max for numbers)
  - Implement pattern validator (regex matching for strings)
  - Implement length validator (min/max for strings and arrays)
  - Register all built-in validators in registry
  - _Requirements: 10.1, 10.2, 10.3_

- [x] 4.1 Write property test for built-in validators
  - **Property 34: Built-in validator parameter application**
  - **Validates: Requirements 10.2, 10.3**

- [x] 5. Implement Expression Evaluator with sandboxing
  - Create ExpressionEvaluator class using isolated-vm
  - Implement syntax validation for JavaScript expressions
  - Create sandboxed execution environment with timeout (100ms)
  - Implement ExpressionUtils with utility functions (isEmpty, isEmail, isUrl, matches, inRange)
  - Add error handling for expression evaluation failures
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 5.1 Write property test for expression context availability
  - **Property 11: Expression context availability**
  - **Validates: Requirements 3.2, 3.4**

- [x] 5.2 Write property test for expression error handling
  - **Property 12: Expression error handling**
  - **Validates: Requirements 3.3, 3.5**

- [x] 5.3 Write property test for sandbox security
  - **Property 10: Sandboxed expression evaluation**
  - **Validates: Requirements 3.1**

- [x] 6. Implement Rule Manager
  - Create RuleManager class with createRule, updateRule, deleteRule methods
  - Implement getRule and listRules with filtering support
  - Implement setRuleStatus for enable/disable functionality
  - Add validateRuleDefinition for rule syntax validation
  - Implement schema property validation (check properties exist)
  - Add circular dependency detection using depth-first search
  - _Requirements: 1.1, 1.2, 1.3, 6.1, 6.2, 6.5, 7.5_

- [x] 6.1 Write property test for schema validation
  - **Property 2: Schema property validation**
  - **Validates: Requirements 1.2**

- [x] 6.2 Write property test for invalid rule rejection
  - **Property 3: Invalid rule rejection**
  - **Validates: Requirements 1.3**

- [x] 6.3 Write property test for rule status toggle
  - **Property 21: Rule status toggle behavior**
  - **Validates: Requirements 6.1, 6.2, 6.5**

- [x] 6.4 Write property test for circular dependency detection
  - **Property 27: Circular dependency detection**
  - **Validates: Requirements 7.5**

- [x] 7. Implement Validation Engine core
  - Create ValidationEngine class with validate method
  - Implement rule loading and filtering based on operation and context
  - Implement priority-based rule sorting and execution
  - Add support for severity-based result handling (errors vs warnings)
  - Implement result aggregation and error/warning grouping
  - Implement dependency-ordered execution using topological sort
  - Add null/undefined handling based on rule specifications
  - _Requirements: 1.4, 2.1, 2.3, 2.4, 4.1, 4.2, 4.3, 4.4, 4.5, 7.2, 7.3_

- [x] 7.1 Write property test for priority-based execution
  - **Property 4: Priority-based execution order**
  - **Validates: Requirements 1.4**

- [x] 7.2 Write property test for operation rejection on failure
  - **Property 8: Operation rejection on validation failure**
  - **Validates: Requirements 2.3**

- [x] 7.3 Write property test for operation success on pass
  - **Property 9: Operation success on validation pass**
  - **Validates: Requirements 2.4, 4.4**

- [x] 7.4 Write property test for severity-based blocking
  - **Property 13: Severity-based blocking behavior**
  - **Validates: Requirements 4.1, 4.2**

- [x] 7.5 Write property test for severity grouping
  - **Property 14: Severity grouping in results**
  - **Validates: Requirements 4.3**

- [x] 7.6 Write property test for default severity
  - **Property 15: Default severity assignment**
  - **Validates: Requirements 4.5**

- [x] 7.7 Write property test for dependency-ordered execution
  - **Property 24: Dependency-ordered execution**
  - **Validates: Requirements 7.2**

- [x] 7.8 Write property test for null handling
  - **Property 25: Null handling per specification**
  - **Validates: Requirements 7.3**

- [x] 8. Integrate custom expression validation into ValidationEngine
  - Update ValidationEngine to use ExpressionEvaluator for custom validators
  - Add expression-based condition evaluation for rules
  - Implement error handling for expression evaluation failures
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 9. Implement property path resolution for nested objects and arrays
  - Add dot notation parser for property paths (e.g., "user.address.city")
  - Implement property value extraction from nested objects
  - Add array index support in paths (e.g., "items[0].name")
  - Implement full path construction for error messages
  - _Requirements: 9.1, 9.2, 9.3, 9.4_

- [x] 9.1 Write property test for nested path resolution
  - **Property 31: Nested property path resolution**
  - **Validates: Requirements 9.1, 9.4**

- [x] 9.2 Write property test for array element validation
  - **Property 32: Array element validation**
  - **Validates: Requirements 9.2, 9.3**

- [x] 9.3 Write property test for array constraints
  - **Property 33: Array constraint validation**
  - **Validates: Requirements 9.5**

- [x] 10. Implement incremental validation for updates
  - Enhance validateProperty method in ValidationEngine
  - Implement modified property detection in ValidationContext
  - Filter rules to only those applicable to changed properties
  - Add dependency tracking to re-validate dependent properties
  - _Requirements: 2.2, 7.1, 7.4_

- [x] 10.1 Write property test for incremental validation
  - **Property 7: Incremental validation on updates**
  - **Validates: Requirements 2.2**

- [x] 10.2 Write property test for multi-property context access
  - **Property 23: Multi-property context access**
  - **Validates: Requirements 7.1**

- [x] 10.3 Write property test for dependency-triggered revalidation
  - **Property 26: Dependency-triggered revalidation**
  - **Validates: Requirements 7.4**

- [x] 11. Implement error message formatting and templating
  - Create error message builder with template interpolation
  - Implement custom error message support from rules
  - Add machine-readable error codes for each validator type
  - Ensure all required fields in error objects (ruleId, propertyPath, message, code)
  - _Requirements: 1.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 11.1 Write property test for custom error message propagation
  - **Property 5: Custom error message propagation**
  - **Validates: Requirements 1.5**

- [x] 11.2 Write property test for complete error information
  - **Property 28: Complete error information**
  - **Validates: Requirements 8.1, 8.3, 8.5**

- [x] 11.3 Write property test for structured error aggregation
  - **Property 29: Structured error aggregation**
  - **Validates: Requirements 8.2**

- [x] 11.4 Write property test for template interpolation
  - **Property 30: Error message template interpolation**
  - **Validates: Requirements 8.4**

- [x] 12. Implement state transition validation
  - Create StateTransitionValidator class
  - Enhance validateStateTransition method in ValidationEngine
  - Implement state machine rule evaluation
  - Add conditional state transition support
  - Provide current and target state to validation rules
  - Generate valid target states for error messages
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 12.1 Write property test for state transition validation
  - **Property 16: State transition validation**
  - **Validates: Requirements 5.1**

- [x] 12.2 Write property test for invalid transition feedback
  - **Property 17: Invalid transition feedback**
  - **Validates: Requirements 5.2**

- [x] 12.3 Write property test for conditional state transitions
  - **Property 18: Conditional state transition evaluation**
  - **Validates: Requirements 5.3**

- [x] 12.4 Write property test for state context availability
  - **Property 19: State context in transition validation**
  - **Validates: Requirements 5.4**

- [x] 12.5 Write property test for permissive default
  - **Property 20: Permissive default for state transitions**
  - **Validates: Requirements 5.5**

- [x] 13. Implement validation before persistence
  - Add pre-persistence hooks to instance operations
  - Ensure validation executes before database writes
  - Implement transaction rollback on validation failure
  - _Requirements: 2.1_

- [x] 13.1 Write property test for validation before persistence
  - **Property 6: Validation before persistence**
  - **Validates: Requirements 2.1**

- [x] 14. Implement multiple validator execution
  - Add support for multiple validators per property
  - Execute all validators and collect all failures
  - Support mixing built-in and custom validators
  - _Requirements: 10.4, 10.5_

- [x] 14.1 Write property test for multiple validator execution
  - **Property 35: Multiple validator execution**
  - **Validates: Requirements 10.4, 10.5**

- [x] 15. Create Next.js API routes for rule management
  - Create src/app/api/validation/rules/route.ts (POST for create, GET for list)
  - Create src/app/api/validation/rules/[id]/route.ts (GET, PATCH, DELETE for individual rules)
  - Create src/app/api/validation/rules/[id]/status/route.ts (PATCH for enable/disable)
  - Create src/app/api/validation/rules/validate/route.ts (POST for rule definition validation)
  - Add request validation and error handling using ValidationMiddleware
  - _Requirements: 1.1, 1.2, 1.3, 6.1, 6.2, 6.4_

- [x] 16. Create standalone validation API endpoint
  - Create src/app/api/validation/validate/route.ts
  - Support all operation types (create, update, delete, state_transition)
  - Return ValidationResult without persisting data
  - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 17. Create Next.js API routes for instance operations with validation
  - Create src/app/api/instances/route.ts (POST for create with validation)
  - Create src/app/api/instances/[id]/route.ts (PATCH for update with validation)
  - Create src/app/api/instances/[id]/state/route.ts (PATCH for state transition with validation)
  - Integrate ValidationMiddleware for automatic validation
  - Format validation errors as HTTP 400 responses
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 5.1_

- [x] 18. Add performance optimizations
  - Implement rule caching with LRU eviction (implemented in RuleCache.ts)
  - Add parallel execution for independent rules (implemented in ParallelExecutor.ts)
  - Pre-compile and cache expressions (implemented in ExpressionEvaluator.ts)
  - Add validation result caching for idempotent operations (implemented in ValidationResultCache.ts)
  - _Requirements: 2.5_

- [x] 19. Add monitoring and logging
  - Log all validation executions with timing
  - Track rule execution frequency
  - Log expression evaluation errors with context
  - Add metrics for validation success/failure rates
  - _Requirements: 3.3_

- [x] 20. Final Checkpoint - Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 21. Write integration tests
  - Test end-to-end validation flow (create instance with rules)
  - Test rule lifecycle (create, update, enable, disable, delete)
  - Test state transition integration
  - Test API endpoint integration
  - Test validation middleware integration
  - _Requirements: All_

- [x] 22. Write comprehensive documentation
  - Document API endpoints with examples
  - Create rule definition guide
  - Document built-in validators
  - Create expression writing guide
  - Add troubleshooting guide
  - _Requirements: All_

# Rule Definition Guide

This guide explains how to create and configure validation rules in the Instance Validation System.

## Table of Contents

- [Rule Structure](#rule-structure)
- [Built-in Validators](#built-in-validators)
- [Custom Expression Validators](#custom-expression-validators)
- [Conditions and Targeting](#conditions-and-targeting)
- [Error Messages and Templates](#error-messages-and-templates)
- [Priority and Execution Order](#priority-and-execution-order)
- [Severity Levels](#severity-levels)
- [State Machine Rules](#state-machine-rules)
- [Best Practices](#best-practices)
- [Examples](#examples)

## Rule Structure

Every validation rule follows this structure:

```typescript
interface ValidationRule {
  id?: string;                    // Auto-generated unique identifier
  name: string;                   // Human-readable rule name
  description?: string;           // Optional detailed description
  enabled: boolean;               // Whether the rule is active
  priority: number;               // Execution order (lower = higher priority)
  severity: 'error' | 'warning'; // Impact level
  targetProperties: string[];     // Properties this rule validates
  conditions?: ValidationCondition; // When this rule applies
  validator: ValidatorDefinition; // The validation logic
  errorMessage?: string;          // Custom error message template
  metadata?: Record<string, unknown>; // Additional rule data
}
```

### Required Fields

- **name**: Must be unique and descriptive
- **enabled**: Set to `true` to activate the rule
- **priority**: Number determining execution order (1 = highest priority)
- **severity**: Either `"error"` (blocks operation) or `"warning"` (allows operation)
- **targetProperties**: Array of property paths to validate
- **validator**: The validation logic definition

### Optional Fields

- **description**: Detailed explanation of the rule's purpose
- **conditions**: Specify when the rule should execute
- **errorMessage**: Custom error message with template variables
- **metadata**: Store additional information about the rule

## Built-in Validators

The system provides several built-in validators for common validation patterns.

### Required Validator

Ensures a value is not null, undefined, or empty.

```json
{
  "name": "Email Required",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email address is required"
}
```

**Parameters:** None

**Validates:** 
- `null` → Invalid
- `undefined` → Invalid
- `""` → Invalid
- `"   "` → Invalid (whitespace only)
- `"value"` → Valid

### Type Validator

Validates that a value matches a specific JavaScript type.

```json
{
  "name": "Age Type Check",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["age"],
  "validator": {
    "type": "built-in",
    "name": "type",
    "params": {
      "expectedType": "number"
    }
  },
  "errorMessage": "Age must be a number"
}
```

**Parameters:**
- `expectedType`: `"string"`, `"number"`, `"boolean"`, `"object"`, `"array"`

**Examples:**
```json
// String validation
{ "expectedType": "string" }

// Array validation
{ "expectedType": "array" }

// Object validation (excludes arrays and null)
{ "expectedType": "object" }
```

### Range Validator

Validates numeric values within a specified range.

```json
{
  "name": "Age Range",
  "enabled": true,
  "priority": 2,
  "severity": "error",
  "targetProperties": ["age"],
  "validator": {
    "type": "built-in",
    "name": "range",
    "params": {
      "min": 18,
      "max": 120
    }
  },
  "errorMessage": "Age must be between ${min} and ${max}"
}
```

**Parameters:**
- `min` (optional): Minimum value (inclusive)
- `max` (optional): Maximum value (inclusive)

**Examples:**
```json
// Minimum only
{ "min": 0 }

// Maximum only
{ "max": 100 }

// Both minimum and maximum
{ "min": 18, "max": 65 }
```

### Pattern Validator

Validates strings against regular expression patterns.

```json
{
  "name": "Email Format",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^[^@]+@[^@]+\\.[^@]+$"
    }
  },
  "errorMessage": "Please enter a valid email address"
}
```

**Parameters:**
- `pattern`: Regular expression string (JavaScript regex syntax)

**Common Patterns:**
```json
// Email
{ "pattern": "^[^@]+@[^@]+\\.[^@]+$" }

// Phone number (US format)
{ "pattern": "^\\+?1?[-.\\s]?\\(?[0-9]{3}\\)?[-.\\s]?[0-9]{3}[-.\\s]?[0-9]{4}$" }

// URL
{ "pattern": "^https?:\\/\\/.+\\..+" }

// Alphanumeric only
{ "pattern": "^[a-zA-Z0-9]+$" }

// Strong password
{ "pattern": "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$" }
```

### Length Validator

Validates the length of strings or arrays.

```json
{
  "name": "Name Length",
  "enabled": true,
  "priority": 2,
  "severity": "warning",
  "targetProperties": ["name"],
  "validator": {
    "type": "built-in",
    "name": "length",
    "params": {
      "min": 2,
      "max": 50
    }
  },
  "errorMessage": "Name must be between ${min} and ${max} characters"
}
```

**Parameters:**
- `min` (optional): Minimum length (inclusive)
- `max` (optional): Maximum length (inclusive)

**Examples:**
```json
// Minimum length only
{ "min": 3 }

// Maximum length only
{ "max": 255 }

// Both minimum and maximum
{ "min": 8, "max": 128 }
```

## Custom Expression Validators

For complex validation logic, use custom JavaScript expressions.

### Basic Expression

```json
{
  "name": "Adult Age Check",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["age"],
  "validator": {
    "type": "custom",
    "expression": "instance.age >= 18"
  },
  "errorMessage": "Must be 18 or older"
}
```

### Multi-Property Validation

```json
{
  "name": "Password Confirmation",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["password", "confirmPassword"],
  "validator": {
    "type": "custom",
    "expression": "instance.password === instance.confirmPassword"
  },
  "errorMessage": "Password and confirmation must match"
}
```

### Complex Business Logic

```json
{
  "name": "Discount Eligibility",
  "enabled": true,
  "priority": 1,
  "severity": "warning",
  "targetProperties": ["membershipLevel", "purchaseAmount", "memberSince"],
  "validator": {
    "type": "custom",
    "expression": `
      const membershipYears = (new Date() - new Date(instance.memberSince)) / (1000 * 60 * 60 * 24 * 365);
      const isEligible = (
        (instance.membershipLevel === 'gold' && membershipYears >= 2) ||
        (instance.membershipLevel === 'silver' && membershipYears >= 5) ||
        (instance.purchaseAmount >= 1000)
      );
      return isEligible;
    `
  },
  "errorMessage": "Customer may be eligible for additional discounts"
}
```

### Available Context Variables

In custom expressions, you have access to:

- `instance`: The current instance data being validated
- `originalInstance`: The original instance data (for updates)
- `operation`: The operation type (`"create"`, `"update"`, `"delete"`, `"state_transition"`)
- `context`: Additional context data
- `utils`: Utility functions

### Utility Functions

The `utils` object provides helpful functions:

```javascript
// Check if value is empty (null, undefined, "", or whitespace)
utils.isEmpty(instance.description)

// Validate email format
utils.isEmail(instance.email)

// Validate URL format
utils.isUrl(instance.website)

// Test against regex pattern
utils.matches(instance.phone, /^\+?1?[-.\\s]?\\(?[0-9]{3}\\)?[-.\\s]?[0-9]{3}[-.\\s]?[0-9]{4}$/)

// Check if number is in range
utils.inRange(instance.age, 18, 65)
```

### Expression Examples

```json
// Email validation using utility
{
  "expression": "utils.isEmail(instance.email)"
}

// Date range validation
{
  "expression": "new Date(instance.startDate) < new Date(instance.endDate)"
}

// Conditional validation based on type
{
  "expression": "instance.type !== 'premium' || (instance.features && instance.features.length > 0)"
}

// Array validation
{
  "expression": "Array.isArray(instance.tags) && instance.tags.length <= 10"
}

// Nested object validation
{
  "expression": "instance.address && instance.address.country && instance.address.postalCode"
}
```

## Conditions and Targeting

Control when rules execute using conditions.

### Operation-Based Conditions

Execute rules only for specific operations:

```json
{
  "name": "Creation Timestamp",
  "conditions": {
    "type": "operation",
    "operations": ["create"]
  },
  "validator": {
    "type": "custom",
    "expression": "instance.createdAt != null"
  }
}
```

### State-Based Conditions

Execute rules only when in specific states:

```json
{
  "name": "Published Content Validation",
  "conditions": {
    "type": "state",
    "states": ["published", "featured"]
  },
  "validator": {
    "type": "built-in",
    "name": "required"
  }
}
```

### Expression-Based Conditions

Use custom logic to determine when rules apply:

```json
{
  "name": "Premium Feature Validation",
  "conditions": {
    "type": "expression",
    "expression": "instance.accountType === 'premium'"
  },
  "validator": {
    "type": "custom",
    "expression": "instance.premiumFeatures && instance.premiumFeatures.length > 0"
  }
}
```

### Complex Conditions

Combine multiple condition types:

```json
{
  "name": "Update Validation for Active Users",
  "conditions": {
    "type": "expression",
    "expression": "context.operations.includes('update') && instance.status === 'active'"
  }
}
```

## Error Messages and Templates

Create informative error messages using template variables.

### Basic Templates

```json
{
  "errorMessage": "Field ${propertyPath} is required"
}
```

### Available Template Variables

- `${propertyPath}`: The property path that failed validation
- `${ruleName}`: The name of the validation rule
- `${ruleId}`: The ID of the validation rule
- `${operation}`: The current operation (create, update, etc.)
- `${value}`: The actual property value
- Any validator parameters (e.g., `${min}`, `${max}`, `${pattern}`)
- Any instance properties (e.g., `${instance.name}`, `${instance.type}`)

### Template Examples

```json
// Range validation
{
  "errorMessage": "${propertyPath} must be between ${min} and ${max}, got ${value}"
}

// Pattern validation
{
  "errorMessage": "${propertyPath} must match the pattern ${pattern}"
}

// Custom with instance data
{
  "errorMessage": "User ${instance.name} cannot perform ${operation} operation on ${propertyPath}"
}

// Conditional messages
{
  "errorMessage": "${instance.type} accounts require ${propertyPath} to be set"
}
```

### Multi-Language Support

Store localized messages in metadata:

```json
{
  "errorMessage": "Email is required",
  "metadata": {
    "errorMessages": {
      "en": "Email is required",
      "es": "El correo electrónico es obligatorio",
      "fr": "L'email est requis"
    }
  }
}
```

## Priority and Execution Order

Rules execute in priority order (lower numbers = higher priority).

### Priority Guidelines

- **1-10**: Critical validation (required fields, data types)
- **11-50**: Business logic validation
- **51-100**: Recommendations and warnings
- **101+**: Optional enhancements

### Example Priority Structure

```json
[
  {
    "name": "Email Required",
    "priority": 1,
    "severity": "error"
  },
  {
    "name": "Email Format",
    "priority": 2,
    "severity": "error"
  },
  {
    "name": "Email Domain Whitelist",
    "priority": 10,
    "severity": "warning"
  },
  {
    "name": "Email Marketing Preferences",
    "priority": 50,
    "severity": "warning"
  }
]
```

### Dependency Management

When rules depend on each other, use priority to ensure correct order:

```json
[
  {
    "name": "Password Required",
    "priority": 1,
    "targetProperties": ["password"],
    "validator": { "type": "built-in", "name": "required" }
  },
  {
    "name": "Password Strength",
    "priority": 2,
    "targetProperties": ["password"],
    "validator": {
      "type": "custom",
      "expression": "instance.password.length >= 8"
    }
  },
  {
    "name": "Password Complexity",
    "priority": 3,
    "targetProperties": ["password"],
    "validator": {
      "type": "built-in",
      "name": "pattern",
      "params": {
        "pattern": "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d).*$"
      }
    }
  }
]
```

## Severity Levels

Choose the appropriate severity for each rule.

### Error Severity

Blocks the operation if validation fails:

```json
{
  "name": "Required Field Validation",
  "severity": "error",
  "validator": {
    "type": "built-in",
    "name": "required"
  }
}
```

**Use for:**
- Required fields
- Data type validation
- Security constraints
- Business rule violations

### Warning Severity

Allows operation to proceed but includes warning in response:

```json
{
  "name": "Recommendation",
  "severity": "warning",
  "validator": {
    "type": "custom",
    "expression": "instance.age >= 18 && instance.age <= 65"
  },
  "errorMessage": "Age outside recommended range for optimal experience"
}
```

**Use for:**
- Recommendations
- Best practices
- Performance suggestions
- Optional enhancements

## State Machine Rules

Define valid state transitions for workflow management.

### Basic State Machine

```json
{
  "name": "Document Workflow",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["state"],
  "conditions": {
    "type": "operation",
    "operations": ["state_transition"]
  },
  "validator": {
    "type": "custom",
    "expression": `
      const validTransitions = {
        'draft': ['review', 'archived'],
        'review': ['approved', 'rejected', 'draft'],
        'approved': ['published', 'archived'],
        'rejected': ['draft', 'archived'],
        'published': ['archived'],
        'archived': []
      };
      
      const currentState = context.currentState;
      const targetState = context.targetState;
      
      return validTransitions[currentState] && 
             validTransitions[currentState].includes(targetState);
    `
  },
  "errorMessage": "Cannot transition from ${currentState} to ${targetState}"
}
```

### Conditional State Transitions

Add conditions based on instance data:

```json
{
  "name": "Approval Workflow",
  "validator": {
    "type": "custom",
    "expression": `
      const currentState = context.currentState;
      const targetState = context.targetState;
      
      // Can only approve if score is high enough
      if (currentState === 'review' && targetState === 'approved') {
        return instance.reviewScore >= 80;
      }
      
      // Can only publish if all required fields are present
      if (currentState === 'approved' && targetState === 'published') {
        return instance.title && instance.content && instance.author;
      }
      
      // Default transitions
      const validTransitions = {
        'draft': ['review'],
        'review': ['approved', 'rejected'],
        'approved': ['published'],
        'rejected': ['draft'],
        'published': []
      };
      
      return validTransitions[currentState] && 
             validTransitions[currentState].includes(targetState);
    `
  }
}
```

### Multi-Entity State Machines

Handle different entity types with different workflows:

```json
{
  "name": "Multi-Entity State Machine",
  "validator": {
    "type": "custom",
    "expression": `
      const entityType = instance.type;
      const currentState = context.currentState;
      const targetState = context.targetState;
      
      const workflows = {
        'user_account': {
          'active': ['inactive', 'suspended'],
          'inactive': ['active', 'deleted'],
          'suspended': ['active', 'deleted'],
          'deleted': []
        },
        'document': {
          'draft': ['review', 'archived'],
          'review': ['approved', 'rejected'],
          'approved': ['published'],
          'published': ['archived'],
          'archived': []
        }
      };
      
      const workflow = workflows[entityType];
      return workflow && workflow[currentState] && 
             workflow[currentState].includes(targetState);
    `
  }
}
```

## Best Practices

### Rule Naming

- Use descriptive, action-oriented names
- Include the property being validated
- Indicate the validation type

**Good:**
- "Email Format Validation"
- "Age Range Check"
- "Password Strength Requirements"

**Avoid:**
- "Rule 1"
- "Validation"
- "Check"

### Property Targeting

- Be specific about which properties are validated
- Use dot notation for nested properties
- Consider array element validation

```json
{
  "targetProperties": [
    "user.email",
    "user.profile.age",
    "addresses[].postalCode"
  ]
}
```

### Error Messages

- Write clear, actionable error messages
- Include expected values or formats
- Use consistent tone and terminology
- Avoid technical jargon

**Good:**
- "Email must be in format: user@domain.com"
- "Age must be between 18 and 120"
- "Password must contain at least 8 characters"

**Avoid:**
- "Invalid input"
- "Validation failed"
- "Error in field"

### Performance Considerations

- Use built-in validators when possible (they're optimized)
- Keep custom expressions simple and fast
- Avoid expensive operations in expressions
- Use appropriate priority ordering

### Testing Rules

Always test your rules with various inputs:

```javascript
// Test valid cases
const validTests = [
  { email: "user@example.com" },
  { email: "test.user+tag@domain.co.uk" }
];

// Test invalid cases
const invalidTests = [
  { email: "" },
  { email: "invalid-email" },
  { email: "@domain.com" }
];

// Test edge cases
const edgeTests = [
  { email: null },
  { email: undefined },
  { email: "a@b.c" }
];
```

## Examples

### Complete User Registration Validation

```json
[
  {
    "name": "Email Required",
    "enabled": true,
    "priority": 1,
    "severity": "error",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "errorMessage": "Email address is required"
  },
  {
    "name": "Email Format",
    "enabled": true,
    "priority": 2,
    "severity": "error",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "pattern",
      "params": {
        "pattern": "^[^@]+@[^@]+\\.[^@]+$"
      }
    },
    "errorMessage": "Please enter a valid email address"
  },
  {
    "name": "Password Required",
    "enabled": true,
    "priority": 1,
    "severity": "error",
    "targetProperties": ["password"],
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "errorMessage": "Password is required"
  },
  {
    "name": "Password Strength",
    "enabled": true,
    "priority": 2,
    "severity": "error",
    "targetProperties": ["password"],
    "validator": {
      "type": "custom",
      "expression": "instance.password && instance.password.length >= 8 && /[A-Z]/.test(instance.password) && /[a-z]/.test(instance.password) && /\\d/.test(instance.password)"
    },
    "errorMessage": "Password must be at least 8 characters with uppercase, lowercase, and number"
  },
  {
    "name": "Age Validation",
    "enabled": true,
    "priority": 10,
    "severity": "error",
    "targetProperties": ["age"],
    "validator": {
      "type": "built-in",
      "name": "range",
      "params": {
        "min": 13,
        "max": 120
      }
    },
    "errorMessage": "Age must be between ${min} and ${max}"
  },
  {
    "name": "Terms Acceptance",
    "enabled": true,
    "priority": 5,
    "severity": "error",
    "targetProperties": ["acceptedTerms"],
    "validator": {
      "type": "custom",
      "expression": "instance.acceptedTerms === true"
    },
    "errorMessage": "You must accept the terms and conditions"
  }
]
```

### E-commerce Order Validation

```json
[
  {
    "name": "Order Items Required",
    "enabled": true,
    "priority": 1,
    "severity": "error",
    "targetProperties": ["items"],
    "validator": {
      "type": "custom",
      "expression": "Array.isArray(instance.items) && instance.items.length > 0"
    },
    "errorMessage": "Order must contain at least one item"
  },
  {
    "name": "Item Quantity Validation",
    "enabled": true,
    "priority": 2,
    "severity": "error",
    "targetProperties": ["items"],
    "validator": {
      "type": "custom",
      "expression": "instance.items.every(item => item.quantity > 0 && item.quantity <= 100)"
    },
    "errorMessage": "Each item quantity must be between 1 and 100"
  },
  {
    "name": "Shipping Address Required",
    "enabled": true,
    "priority": 5,
    "severity": "error",
    "targetProperties": ["shippingAddress"],
    "conditions": {
      "type": "expression",
      "expression": "instance.orderType !== 'digital'"
    },
    "validator": {
      "type": "custom",
      "expression": "instance.shippingAddress && instance.shippingAddress.street && instance.shippingAddress.city && instance.shippingAddress.postalCode"
    },
    "errorMessage": "Complete shipping address is required for physical orders"
  },
  {
    "name": "Payment Method Required",
    "enabled": true,
    "priority": 3,
    "severity": "error",
    "targetProperties": ["paymentMethod"],
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "errorMessage": "Payment method is required"
  },
  {
    "name": "Discount Code Validation",
    "enabled": true,
    "priority": 10,
    "severity": "warning",
    "targetProperties": ["discountCode"],
    "conditions": {
      "type": "expression",
      "expression": "instance.discountCode && instance.discountCode.length > 0"
    },
    "validator": {
      "type": "custom",
      "expression": "utils.matches(instance.discountCode, /^[A-Z0-9]{6,12}$/)"
    },
    "errorMessage": "Discount code format appears invalid"
  }
]
```

### Content Management System

```json
[
  {
    "name": "Title Required",
    "enabled": true,
    "priority": 1,
    "severity": "error",
    "targetProperties": ["title"],
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "errorMessage": "Article title is required"
  },
  {
    "name": "Title Length",
    "enabled": true,
    "priority": 2,
    "severity": "error",
    "targetProperties": ["title"],
    "validator": {
      "type": "built-in",
      "name": "length",
      "params": {
        "min": 5,
        "max": 100
      }
    },
    "errorMessage": "Title must be between ${min} and ${max} characters"
  },
  {
    "name": "Content Required for Published",
    "enabled": true,
    "priority": 1,
    "severity": "error",
    "targetProperties": ["content"],
    "conditions": {
      "type": "expression",
      "expression": "instance.status === 'published'"
    },
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "errorMessage": "Content is required for published articles"
  },
  {
    "name": "Author Assignment",
    "enabled": true,
    "priority": 5,
    "severity": "error",
    "targetProperties": ["authorId"],
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "errorMessage": "Author must be assigned to article"
  },
  {
    "name": "SEO Recommendations",
    "enabled": true,
    "priority": 50,
    "severity": "warning",
    "targetProperties": ["metaDescription", "keywords"],
    "validator": {
      "type": "custom",
      "expression": "instance.metaDescription && instance.metaDescription.length >= 120 && instance.keywords && instance.keywords.length >= 3"
    },
    "errorMessage": "Consider adding meta description (120+ chars) and keywords (3+) for better SEO"
  }
]
```

This guide provides comprehensive coverage of rule definition capabilities. For more advanced scenarios or specific use cases, consult the API Reference and Expression Writing Guide.
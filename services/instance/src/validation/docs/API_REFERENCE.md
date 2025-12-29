# Instance Validation System - API Reference

This document provides comprehensive documentation for all API endpoints in the Instance Validation System.

## Table of Contents

- [Authentication](#authentication)
- [Error Handling](#error-handling)
- [Validation Rules API](#validation-rules-api)
- [Instance Management API](#instance-management-api)
- [Validation API](#validation-api)
- [Rate Limiting](#rate-limiting)
- [Examples](#examples)

## Authentication

All API endpoints require proper authentication. Include the authorization header in all requests:

```http
Authorization: Bearer <your-api-token>
```

## Error Handling

All endpoints return consistent error responses following this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {} // Optional additional details
  }
}
```

### Common Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `INVALID_REQUEST` | 400 | Request body is malformed or missing required fields |
| `VALIDATION_FAILED` | 400 | Data failed validation rules |
| `STATE_TRANSITION_FAILED` | 400 | State transition is not allowed |
| `NOT_FOUND` | 404 | Resource not found |
| `VALIDATION_TIMEOUT` | 408 | Validation exceeded 100ms timeout |
| `EXPRESSION_ERROR` | 422 | Error in custom validation expression |
| `INTERNAL_ERROR` | 500 | Server error during processing |

## Validation Rules API

### Create Validation Rule

Creates a new validation rule in the system.

**Endpoint:** `POST /api/validation/rules`

**Request Body:**
```json
{
  "name": "Email Required",
  "description": "Email field is required for all users",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "conditions": {
    "type": "operation",
    "operations": ["create", "update"]
  },
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required for user accounts"
}
```

**Response (201):**
```json
{
  "id": "rule_1703764800000_abc123",
  "name": "Email Required",
  "description": "Email field is required for all users",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "conditions": {
    "type": "operation",
    "operations": ["create", "update"]
  },
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required for user accounts",
  "metadata": {},
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:00:00.000Z"
}
```

### List Validation Rules

Retrieves all validation rules with optional filtering.

**Endpoint:** `GET /api/validation/rules`

**Query Parameters:**
- `enabled` (boolean): Filter by enabled status
- `severity` (string): Filter by severity ("error" or "warning")
- `targetProperty` (string): Filter by target property name
- `limit` (number): Maximum number of rules to return (default: 100)
- `offset` (number): Number of rules to skip (default: 0)

**Examples:**
```http
GET /api/validation/rules
GET /api/validation/rules?enabled=true&severity=error
GET /api/validation/rules?targetProperty=email&limit=10
```

**Response (200):**
```json
{
  "rules": [
    {
      "id": "rule_1703764800000_abc123",
      "name": "Email Required",
      "enabled": true,
      "priority": 1,
      "severity": "error",
      "targetProperties": ["email"],
      "validator": {
        "type": "built-in",
        "name": "required"
      },
      "createdAt": "2023-12-28T10:00:00.000Z",
      "updatedAt": "2023-12-28T10:00:00.000Z"
    }
  ],
  "total": 1,
  "limit": 100,
  "offset": 0
}
```

### Get Validation Rule

Retrieves a specific validation rule by ID.

**Endpoint:** `GET /api/validation/rules/{ruleId}`

**Response (200):**
```json
{
  "id": "rule_1703764800000_abc123",
  "name": "Email Required",
  "description": "Email field is required for all users",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "conditions": {
    "type": "operation",
    "operations": ["create", "update"]
  },
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required for user accounts",
  "metadata": {},
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:00:00.000Z"
}
```

### Update Validation Rule

Updates an existing validation rule.

**Endpoint:** `PATCH /api/validation/rules/{ruleId}`

**Request Body (partial update):**
```json
{
  "name": "Updated Email Required",
  "description": "Updated description for email validation",
  "priority": 2,
  "errorMessage": "A valid email address is required"
}
```

**Response (200):**
```json
{
  "id": "rule_1703764800000_abc123",
  "name": "Updated Email Required",
  "description": "Updated description for email validation",
  "enabled": true,
  "priority": 2,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "A valid email address is required",
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:05:00.000Z"
}
```

### Delete Validation Rule

Deletes a validation rule from the system.

**Endpoint:** `DELETE /api/validation/rules/{ruleId}`

**Response:** `204 No Content`

### Enable/Disable Validation Rule

Enables or disables a validation rule without deleting it.

**Endpoint:** `PATCH /api/validation/rules/{ruleId}/status`

**Request Body:**
```json
{
  "enabled": false
}
```

**Response (200):**
```json
{
  "id": "rule_1703764800000_abc123",
  "name": "Email Required",
  "enabled": false,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:10:00.000Z"
}
```

### Validate Rule Definition

Validates a rule definition without creating it in the system.

**Endpoint:** `POST /api/validation/rules/validate`

**Request Body:**
```json
{
  "name": "Test Rule",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^[^@]+@[^@]+\\.[^@]+$"
    }
  }
}
```

**Response (200) - Valid:**
```json
{
  "valid": true,
  "errors": []
}
```

**Response (200) - Invalid:**
```json
{
  "valid": false,
  "errors": [
    "Rule name must be at least 3 characters long",
    "Pattern parameter must be a valid regular expression"
  ]
}
```

## Instance Management API

### Create Instance

Creates a new instance with automatic validation.

**Endpoint:** `POST /api/instances`

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "age": 30,
  "type": "user_account",
  "status": "active"
}
```

**Response (201) - Success:**
```json
{
  "id": "instance_1703764800000_xyz789",
  "data": {
    "name": "John Doe",
    "email": "john.doe@example.com",
    "age": 30,
    "type": "user_account",
    "status": "active"
  },
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:00:00.000Z"
}
```

**Response (400) - Validation Failed:**
```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Instance validation failed",
    "details": {
      "valid": false,
      "errors": [
        {
          "ruleId": "rule_email_format",
          "ruleName": "Email Format Validation",
          "propertyPath": "email",
          "message": "Email must be a valid email address",
          "code": "INVALID_EMAIL_FORMAT",
          "severity": "error"
        }
      ],
      "warnings": [
        {
          "ruleId": "rule_age_recommendation",
          "ruleName": "Age Recommendation",
          "propertyPath": "age",
          "message": "Age should be between 18 and 65 for optimal experience",
          "code": "AGE_RECOMMENDATION",
          "severity": "warning"
        }
      ],
      "executedRules": ["rule_email_format", "rule_age_recommendation"]
    }
  }
}
```

### Update Instance

Updates an existing instance with incremental validation.

**Endpoint:** `PATCH /api/instances/{instanceId}`

**Request Body:**
```json
{
  "data": {
    "name": "John Smith",
    "email": "john.smith@example.com"
  },
  "modifiedProperties": ["name", "email"]
}
```

**Response (200) - Success:**
```json
{
  "id": "instance_1703764800000_xyz789",
  "data": {
    "name": "John Smith",
    "email": "john.smith@example.com",
    "age": 30,
    "type": "user_account",
    "status": "active"
  },
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:15:00.000Z"
}
```

### Update Instance State

Updates an instance's state with state transition validation.

**Endpoint:** `PATCH /api/instances/{instanceId}/state`

**Request Body:**
```json
{
  "state": "inactive",
  "metadata": {
    "reason": "User requested deactivation",
    "requestedBy": "admin@example.com"
  }
}
```

**Response (200) - Success:**
```json
{
  "id": "instance_1703764800000_xyz789",
  "data": {
    "name": "John Smith",
    "email": "john.smith@example.com",
    "age": 30,
    "type": "user_account",
    "state": "inactive"
  },
  "createdAt": "2023-12-28T10:00:00.000Z",
  "updatedAt": "2023-12-28T10:20:00.000Z"
}
```

**Response (400) - Invalid State Transition:**
```json
{
  "error": {
    "code": "STATE_TRANSITION_FAILED",
    "message": "State transition validation failed",
    "details": {
      "valid": false,
      "errors": [
        {
          "ruleId": "state_machine_user_workflow",
          "ruleName": "User Account State Machine",
          "propertyPath": "state",
          "message": "Cannot transition from 'active' to 'deleted'. Valid transitions: ['inactive', 'suspended']",
          "code": "INVALID_STATE_TRANSITION",
          "severity": "error"
        }
      ],
      "warnings": [],
      "executedRules": ["state_machine_user_workflow"],
      "validTargetStates": ["inactive", "suspended"]
    }
  }
}
```

## Validation API

### Validate Data

Validates data against rules without persisting it.

**Endpoint:** `POST /api/validation/validate`

**Request Body:**
```json
{
  "operation": "create",
  "instance": {
    "name": "Jane Doe",
    "email": "jane.doe@example.com",
    "age": 25
  },
  "metadata": {
    "source": "web_form",
    "userAgent": "Mozilla/5.0..."
  }
}
```

**Response (200):**
```json
{
  "valid": true,
  "errors": [],
  "warnings": [
    {
      "ruleId": "rule_name_length",
      "ruleName": "Name Length Recommendation",
      "propertyPath": "name",
      "message": "Names longer than 20 characters may be truncated in some displays",
      "code": "LONG_NAME_WARNING",
      "severity": "warning"
    }
  ],
  "executedRules": ["rule_email_required", "rule_email_format", "rule_name_length"],
  "executionTime": 45
}
```

### Validate State Transition

Validates a state transition without applying it.

**Endpoint:** `POST /api/validation/validate/state-transition`

**Request Body:**
```json
{
  "currentState": "active",
  "targetState": "suspended",
  "instance": {
    "name": "John Doe",
    "email": "john.doe@example.com",
    "type": "user_account",
    "violationCount": 2
  }
}
```

**Response (200):**
```json
{
  "valid": true,
  "errors": [],
  "warnings": [],
  "executedRules": ["state_machine_user_workflow", "suspension_criteria"],
  "validTargetStates": ["inactive", "suspended", "deleted"],
  "executionTime": 32
}
```

## Rate Limiting

API endpoints are rate-limited to ensure system stability:

- **Rule Management**: 100 requests per minute per API key
- **Instance Operations**: 1000 requests per minute per API key  
- **Validation**: 5000 requests per minute per API key

Rate limit headers are included in all responses:

```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1703764860
```

## Examples

### Complete Rule Creation Workflow

```javascript
// 1. Create a built-in validator rule
const emailRule = await fetch('/api/validation/rules', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-api-token'
  },
  body: JSON.stringify({
    name: 'Email Format Validation',
    description: 'Validates email format using regex pattern',
    enabled: true,
    priority: 1,
    severity: 'error',
    targetProperties: ['email'],
    conditions: {
      type: 'operation',
      operations: ['create', 'update']
    },
    validator: {
      type: 'built-in',
      name: 'pattern',
      params: {
        pattern: '^[^@]+@[^@]+\\.[^@]+$'
      }
    },
    errorMessage: 'Please enter a valid email address (e.g., user@example.com)'
  })
});

// 2. Create a custom expression rule
const ageRule = await fetch('/api/validation/rules', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-api-token'
  },
  body: JSON.stringify({
    name: 'Age Validation',
    description: 'Validates user age is within acceptable range',
    enabled: true,
    priority: 2,
    severity: 'warning',
    targetProperties: ['age'],
    validator: {
      type: 'custom',
      expression: 'instance.age >= 13 && instance.age <= 120'
    },
    errorMessage: 'Age must be between 13 and 120 years'
  })
});

// 3. Test validation before creating instance
const validationTest = await fetch('/api/validation/validate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-api-token'
  },
  body: JSON.stringify({
    operation: 'create',
    instance: {
      name: 'Test User',
      email: 'test@example.com',
      age: 25
    }
  })
});

const validationResult = await validationTest.json();
console.log('Validation result:', validationResult);

// 4. Create instance if validation passes
if (validationResult.valid) {
  const instance = await fetch('/api/instances', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your-api-token'
    },
    body: JSON.stringify({
      name: 'Test User',
      email: 'test@example.com',
      age: 25,
      type: 'user_account'
    })
  });
  
  const createdInstance = await instance.json();
  console.log('Created instance:', createdInstance);
}
```

### State Machine Workflow

```javascript
// 1. Create state transition rules
const stateRule = await fetch('/api/validation/rules', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-api-token'
  },
  body: JSON.stringify({
    name: 'User Account State Machine',
    description: 'Defines valid state transitions for user accounts',
    enabled: true,
    priority: 1,
    severity: 'error',
    targetProperties: ['state'],
    conditions: {
      type: 'operation',
      operations: ['state_transition']
    },
    validator: {
      type: 'custom',
      expression: `
        const validTransitions = {
          'active': ['inactive', 'suspended'],
          'inactive': ['active', 'deleted'],
          'suspended': ['active', 'deleted'],
          'deleted': []
        };
        
        const currentState = context.currentState;
        const targetState = context.targetState;
        
        return validTransitions[currentState] && 
               validTransitions[currentState].includes(targetState);
      `
    },
    errorMessage: 'Invalid state transition from ${currentState} to ${targetState}'
  })
});

// 2. Test state transition
const transitionTest = await fetch('/api/validation/validate/state-transition', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer your-api-token'
  },
  body: JSON.stringify({
    currentState: 'active',
    targetState: 'suspended',
    instance: {
      name: 'John Doe',
      email: 'john@example.com',
      type: 'user_account'
    }
  })
});

// 3. Apply state transition if valid
const transitionResult = await transitionTest.json();
if (transitionResult.valid) {
  const stateUpdate = await fetch('/api/instances/instance_123/state', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer your-api-token'
    },
    body: JSON.stringify({
      state: 'suspended',
      metadata: {
        reason: 'Policy violation',
        suspendedBy: 'admin@example.com'
      }
    })
  });
}
```

### Bulk Operations with Error Handling

```javascript
async function createMultipleInstances(instances) {
  const results = [];
  
  for (const instanceData of instances) {
    try {
      // Validate first
      const validation = await fetch('/api/validation/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer your-api-token'
        },
        body: JSON.stringify({
          operation: 'create',
          instance: instanceData
        })
      });
      
      const validationResult = await validation.json();
      
      if (!validationResult.valid) {
        results.push({
          data: instanceData,
          success: false,
          errors: validationResult.errors,
          warnings: validationResult.warnings
        });
        continue;
      }
      
      // Create instance
      const response = await fetch('/api/instances', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer your-api-token'
        },
        body: JSON.stringify(instanceData)
      });
      
      if (response.ok) {
        const instance = await response.json();
        results.push({
          data: instanceData,
          success: true,
          instance: instance,
          warnings: validationResult.warnings
        });
      } else {
        const error = await response.json();
        results.push({
          data: instanceData,
          success: false,
          error: error
        });
      }
      
    } catch (error) {
      results.push({
        data: instanceData,
        success: false,
        error: { message: error.message }
      });
    }
  }
  
  return results;
}

// Usage
const instances = [
  { name: 'User 1', email: 'user1@example.com', age: 25 },
  { name: 'User 2', email: 'invalid-email', age: 30 },
  { name: 'User 3', email: 'user3@example.com', age: 150 }
];

const results = await createMultipleInstances(instances);
console.log('Bulk creation results:', results);
```

## SDK Integration

For easier integration, consider using the official SDK:

```javascript
import { ValidationClient } from '@instance-validation/sdk';

const client = new ValidationClient({
  apiKey: 'your-api-token',
  baseUrl: 'https://api.yourservice.com'
});

// Create rule
const rule = await client.rules.create({
  name: 'Email Required',
  targetProperties: ['email'],
  validator: { type: 'built-in', name: 'required' }
});

// Validate data
const result = await client.validate({
  operation: 'create',
  instance: { name: 'John', email: 'john@example.com' }
});

// Create instance
const instance = await client.instances.create({
  name: 'John Doe',
  email: 'john@example.com'
});
```
# Instance Management API

This directory contains API routes for managing instances with automatic validation.

## Endpoints

### POST /api/instances
Creates a new instance with validation.

**Request Body:**
```json
{
  "name": "Instance Name",
  "email": "user@example.com",
  "type": "user_account",
  "status": "active"
}
```

**Success Response (201):**
```json
{
  "id": "instance_1234567890_abc123",
  "data": {
    "name": "Instance Name",
    "email": "user@example.com",
    "type": "user_account", 
    "status": "active"
  },
  "createdAt": "2023-12-18T10:00:00.000Z",
  "updatedAt": "2023-12-18T10:00:00.000Z"
}
```

**Validation Error Response (400):**
```json
{
  "error": {
    "code": "VALIDATION_FAILED",
    "message": "Instance validation failed",
    "details": {
      "valid": false,
      "errors": [
        {
          "ruleId": "rule_123",
          "ruleName": "Email Format",
          "propertyPath": "email",
          "message": "Email must be a valid email address",
          "code": "INVALID_EMAIL",
          "severity": "error"
        }
      ],
      "warnings": [],
      "executedRules": ["rule_123"]
    }
  }
}
```

### PATCH /api/instances/[id]
Updates an existing instance with validation.

**Request Body:**
```json
{
  "data": {
    "name": "Updated Name",
    "email": "newemail@example.com"
  },
  "modifiedProperties": ["name", "email"]
}
```

**Success Response (200):**
```json
{
  "id": "instance_1234567890_abc123",
  "data": {
    "name": "Updated Name",
    "email": "newemail@example.com",
    "type": "user_account",
    "status": "active"
  },
  "createdAt": "2023-12-18T10:00:00.000Z",
  "updatedAt": "2023-12-18T10:05:00.000Z"
}
```

### PATCH /api/instances/[id]/state
Updates an instance's state with state transition validation.

**Request Body:**
```json
{
  "state": "inactive",
  "metadata": {
    "reason": "User requested deactivation"
  }
}
```

**Success Response (200):**
```json
{
  "id": "instance_1234567890_abc123",
  "data": {
    "name": "Updated Name",
    "email": "newemail@example.com",
    "type": "user_account",
    "state": "inactive"
  },
  "createdAt": "2023-12-18T10:00:00.000Z",
  "updatedAt": "2023-12-18T10:10:00.000Z"
}
```

**State Transition Error Response (400):**
```json
{
  "error": {
    "code": "STATE_TRANSITION_FAILED",
    "message": "State transition from 'active' to 'deleted' is not allowed",
    "details": {
      "valid": false,
      "errors": [
        {
          "ruleId": "state_rule_456",
          "ruleName": "Valid State Transitions",
          "propertyPath": "state",
          "message": "Cannot transition directly from 'active' to 'deleted'. Valid transitions: ['inactive', 'suspended']",
          "code": "INVALID_STATE_TRANSITION",
          "severity": "error"
        }
      ],
      "warnings": [],
      "executedRules": ["state_rule_456"]
    }
  }
}
```

## Error Codes

- `INVALID_REQUEST` - Request body is malformed or missing required fields
- `VALIDATION_FAILED` - Instance data failed validation rules
- `STATE_TRANSITION_FAILED` - State transition is not allowed
- `VALIDATION_TIMEOUT` - Validation took longer than 100ms
- `EXPRESSION_ERROR` - Error in custom validation expression
- `NOT_FOUND` - Instance with specified ID not found
- `INTERNAL_ERROR` - Server error during processing

## Validation Integration

All endpoints automatically integrate with the ValidationMiddleware to:

1. **Execute validation before persistence** - Validation runs before any database writes
2. **Handle incremental validation** - Updates only validate modified properties
3. **Support state transition validation** - State changes validate against state machine rules
4. **Format validation errors** - Consistent error response format with detailed validation results
5. **Handle timeouts** - Validation has a 100ms timeout limit per requirements

## Mock Implementation Notes

The current implementation uses mock persistence operations for demonstration. In a production environment:

- Replace mock persistence with actual database operations
- Implement proper transaction handling with rollback support
- Add authentication and authorization middleware
- Implement proper instance lookup for updates and state transitions
- Add logging and monitoring for validation performance
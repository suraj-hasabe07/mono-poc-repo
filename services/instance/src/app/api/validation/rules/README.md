# Validation Rules API

This directory contains the Next.js API routes for managing validation rules in the Instance Management Service.

## Endpoints

### Create Rule
**POST** `/api/validation/rules`

Creates a new validation rule.

**Request Body:**
```json
{
  "name": "Email Required",
  "description": "Email field is required for all users",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required"
}
```

**Response (201):**
```json
{
  "id": "rule_1234567890_abc123",
  "name": "Email Required",
  "description": "Email field is required for all users",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required",
  "createdAt": "2023-12-17T10:00:00Z",
  "updatedAt": "2023-12-17T10:00:00Z"
}
```

### List Rules
**GET** `/api/validation/rules`

Lists all validation rules with optional filtering.

**Query Parameters:**
- `enabled` (boolean): Filter by enabled status
- `severity` (string): Filter by severity ("error" or "warning")
- `targetProperty` (string): Filter by target property name

**Examples:**
- `GET /api/validation/rules` - Get all rules
- `GET /api/validation/rules?enabled=true` - Get only enabled rules
- `GET /api/validation/rules?severity=error&enabled=true` - Get enabled error rules

**Response (200):**
```json
[
  {
    "id": "rule_1234567890_abc123",
    "name": "Email Required",
    "enabled": true,
    "severity": "error",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "required"
    },
    "createdAt": "2023-12-17T10:00:00Z",
    "updatedAt": "2023-12-17T10:00:00Z"
  }
]
```

### Get Rule
**GET** `/api/validation/rules/[id]`

Gets a specific validation rule by ID.

**Response (200):**
```json
{
  "id": "rule_1234567890_abc123",
  "name": "Email Required",
  "description": "Email field is required for all users",
  "enabled": true,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required",
  "createdAt": "2023-12-17T10:00:00Z",
  "updatedAt": "2023-12-17T10:00:00Z"
}
```

### Update Rule
**PATCH** `/api/validation/rules/[id]`

Updates a specific validation rule.

**Request Body (partial):**
```json
{
  "name": "Updated Email Required",
  "description": "Updated description",
  "priority": 2
}
```

**Response (200):**
```json
{
  "id": "rule_1234567890_abc123",
  "name": "Updated Email Required",
  "description": "Updated description",
  "enabled": true,
  "priority": 2,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "errorMessage": "Email is required",
  "createdAt": "2023-12-17T10:00:00Z",
  "updatedAt": "2023-12-17T10:15:00Z"
}
```

### Delete Rule
**DELETE** `/api/validation/rules/[id]`

Deletes a specific validation rule.

**Response:** `204 No Content`

### Enable/Disable Rule
**PATCH** `/api/validation/rules/[id]/status`

Enables or disables a specific validation rule.

**Request Body:**
```json
{
  "enabled": false
}
```

**Response (200):**
```json
{
  "id": "rule_1234567890_abc123",
  "name": "Email Required",
  "enabled": false,
  "priority": 1,
  "severity": "error",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  },
  "createdAt": "2023-12-17T10:00:00Z",
  "updatedAt": "2023-12-17T10:20:00Z"
}
```

### Validate Rule Definition
**POST** `/api/validation/rules/validate`

Validates a rule definition without creating it.

**Request Body:**
```json
{
  "name": "Test Rule",
  "targetProperties": ["email"],
  "validator": {
    "type": "built-in",
    "name": "required"
  }
}
```

**Response (200):**
```json
{
  "valid": true,
  "errors": []
}
```

**Response for invalid rule (200):**
```json
{
  "valid": false,
  "errors": [
    "Rule name is required",
    "At least one target property is required"
  ]
}
```

## Error Responses

All endpoints return consistent error responses:

**400 Bad Request:**
```json
{
  "error": {
    "code": "INVALID_REQUEST",
    "message": "Rule name is required and must be a string"
  }
}
```

**404 Not Found:**
```json
{
  "error": {
    "code": "NOT_FOUND",
    "message": "Rule with id rule_123 not found"
  }
}
```

**500 Internal Server Error:**
```json
{
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "Failed to create rule"
  }
}
```

## Usage Examples

### Creating a Built-in Validator Rule
```javascript
const response = await fetch('/api/validation/rules', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    name: 'Email Format Validation',
    targetProperties: ['email'],
    validator: {
      type: 'built-in',
      name: 'pattern',
      params: {
        pattern: '^[^@]+@[^@]+\\.[^@]+$'
      }
    },
    errorMessage: 'Please enter a valid email address'
  })
});

const rule = await response.json();
```

### Creating a Custom Expression Rule
```javascript
const response = await fetch('/api/validation/rules', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    name: 'Age Validation',
    targetProperties: ['age'],
    validator: {
      type: 'custom',
      expression: 'instance.age >= 18 && instance.age <= 120'
    },
    errorMessage: 'Age must be between 18 and 120'
  })
});

const rule = await response.json();
```

### Listing and Filtering Rules
```javascript
// Get all enabled error rules
const response = await fetch('/api/validation/rules?enabled=true&severity=error');
const rules = await response.json();

// Get rules targeting a specific property
const emailRules = await fetch('/api/validation/rules?targetProperty=email');
const emailValidationRules = await emailRules.json();
```

## Integration with Validation Middleware

These API routes work in conjunction with the ValidationMiddleware to provide request validation and error handling. The middleware automatically validates requests and formats error responses according to the API specification.
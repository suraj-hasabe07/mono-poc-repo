# Built-in Validators Reference

This document provides comprehensive documentation for all built-in validators available in the Instance Validation System.

## Table of Contents

- [Overview](#overview)
- [Required Validator](#required-validator)
- [Type Validator](#type-validator)
- [Range Validator](#range-validator)
- [Pattern Validator](#pattern-validator)
- [Length Validator](#length-validator)
- [Common Patterns](#common-patterns)
- [Validator Combinations](#validator-combinations)
- [Error Codes](#error-codes)
- [Performance Notes](#performance-notes)

## Overview

Built-in validators provide optimized, tested validation logic for common use cases. They are faster and more reliable than custom expressions for standard validation patterns.

### Validator Structure

All built-in validators follow this structure:

```json
{
  "validator": {
    "type": "built-in",
    "name": "validator_name",
    "params": {
      // Validator-specific parameters
    }
  }
}
```

### Common Features

- **Null Safety**: All validators handle `null` and `undefined` values gracefully
- **Type Coercion**: Automatic type conversion where appropriate
- **Optimized Performance**: Faster execution than custom expressions
- **Consistent Error Messages**: Standardized error codes and messages
- **Parameter Validation**: Invalid parameters are caught during rule creation

## Required Validator

Validates that a value is present and not empty.

### Usage

```json
{
  "validator": {
    "type": "built-in",
    "name": "required"
  }
}
```

### Parameters

None required.

### Validation Logic

A value is considered **invalid** if it is:
- `null`
- `undefined`
- Empty string (`""`)
- String containing only whitespace (`"   "`)

A value is considered **valid** if it is:
- Any non-empty string
- Any number (including `0`)
- Any boolean value (`true` or `false`)
- Any object or array (including empty ones)

### Examples

```javascript
// Valid values
"hello"           // ✓ Valid
"0"               // ✓ Valid
0                 // ✓ Valid
false             // ✓ Valid
[]                // ✓ Valid
{}                // ✓ Valid

// Invalid values
null              // ✗ Invalid
undefined         // ✗ Invalid
""                // ✗ Invalid
"   "             // ✗ Invalid (whitespace only)
"\t\n"            // ✗ Invalid (whitespace only)
```

### Error Messages

**Default:** `"Field is required"`

**Template Variables:**
- `${propertyPath}`: The property path being validated

**Custom Message Example:**
```json
{
  "errorMessage": "${propertyPath} is required and cannot be empty"
}
```

### Use Cases

- Required form fields
- Mandatory configuration values
- Essential data integrity checks

## Type Validator

Validates that a value matches a specific JavaScript type.

### Usage

```json
{
  "validator": {
    "type": "built-in",
    "name": "type",
    "params": {
      "expectedType": "string"
    }
  }
}
```

### Parameters

- **expectedType** (required): The expected JavaScript type
  - `"string"`: String values
  - `"number"`: Numeric values (including integers and floats)
  - `"boolean"`: Boolean values (`true` or `false`)
  - `"object"`: Object values (excludes arrays and `null`)
  - `"array"`: Array values
  - `"function"`: Function values
  - `"date"`: Date objects

### Validation Logic

Uses JavaScript's `typeof` operator with special handling for:
- **Arrays**: Detected using `Array.isArray()`
- **Null**: Treated as invalid for all types
- **Date Objects**: Detected using `instanceof Date`

### Examples

#### String Type
```json
{
  "params": { "expectedType": "string" }
}
```

```javascript
// Valid
"hello"           // ✓ Valid
"123"             // ✓ Valid
""                // ✓ Valid

// Invalid
123               // ✗ Invalid
true              // ✗ Invalid
null              // ✗ Invalid
```

#### Number Type
```json
{
  "params": { "expectedType": "number" }
}
```

```javascript
// Valid
42                // ✓ Valid
3.14              // ✓ Valid
0                 // ✓ Valid
-10               // ✓ Valid
Infinity          // ✓ Valid

// Invalid
"42"              // ✗ Invalid
NaN               // ✗ Invalid (special case)
null              // ✗ Invalid
```

#### Boolean Type
```json
{
  "params": { "expectedType": "boolean" }
}
```

```javascript
// Valid
true              // ✓ Valid
false             // ✓ Valid

// Invalid
"true"            // ✗ Invalid
1                 // ✗ Invalid
0                 // ✗ Invalid
null              // ✗ Invalid
```

#### Object Type
```json
{
  "params": { "expectedType": "object" }
}
```

```javascript
// Valid
{}                // ✓ Valid
{ key: "value" }  // ✓ Valid
new Date()        // ✓ Valid

// Invalid
[]                // ✗ Invalid (arrays are excluded)
null              // ✗ Invalid
"object"          // ✗ Invalid
```

#### Array Type
```json
{
  "params": { "expectedType": "array" }
}
```

```javascript
// Valid
[]                // ✓ Valid
[1, 2, 3]         // ✓ Valid
["a", "b"]        // ✓ Valid

// Invalid
{}                // ✗ Invalid
null              // ✗ Invalid
"array"           // ✗ Invalid
```

### Error Messages

**Default:** `"Expected ${expectedType}, got ${actualType}"`

**Template Variables:**
- `${propertyPath}`: The property path being validated
- `${expectedType}`: The expected type
- `${actualType}`: The actual type of the value

**Custom Message Example:**
```json
{
  "errorMessage": "${propertyPath} must be a ${expectedType}"
}
```

### Use Cases

- API input validation
- Configuration type checking
- Data model enforcement

## Range Validator

Validates that numeric values fall within a specified range.

### Usage

```json
{
  "validator": {
    "type": "built-in",
    "name": "range",
    "params": {
      "min": 0,
      "max": 100
    }
  }
}
```

### Parameters

- **min** (optional): Minimum value (inclusive)
- **max** (optional): Maximum value (inclusive)

At least one parameter must be provided.

### Validation Logic

- Non-numeric values are automatically invalid
- `null` and `undefined` values are invalid
- `NaN` and `Infinity` values are invalid
- Comparison is inclusive (value can equal min/max)

### Examples

#### Minimum Only
```json
{
  "params": { "min": 18 }
}
```

```javascript
// Valid
18                // ✓ Valid (equals minimum)
25                // ✓ Valid
100               // ✓ Valid

// Invalid
17                // ✗ Invalid (below minimum)
0                 // ✗ Invalid
-5                // ✗ Invalid
```

#### Maximum Only
```json
{
  "params": { "max": 100 }
}
```

```javascript
// Valid
100               // ✓ Valid (equals maximum)
50                // ✓ Valid
0                 // ✓ Valid
-10               // ✓ Valid

// Invalid
101               // ✗ Invalid (above maximum)
150               // ✗ Invalid
```

#### Both Minimum and Maximum
```json
{
  "params": { "min": 18, "max": 65 }
}
```

```javascript
// Valid
18                // ✓ Valid
30                // ✓ Valid
65                // ✓ Valid

// Invalid
17                // ✗ Invalid (below minimum)
66                // ✗ Invalid (above maximum)
"25"              // ✗ Invalid (not a number)
```

#### Decimal Values
```json
{
  "params": { "min": 0.1, "max": 99.9 }
}
```

```javascript
// Valid
0.1               // ✓ Valid
50.5              // ✓ Valid
99.9              // ✓ Valid

// Invalid
0.05              // ✗ Invalid
100.0             // ✗ Invalid
```

### Error Messages

**Default:** 
- Min only: `"Value must be at least ${min}"`
- Max only: `"Value must be at most ${max}"`
- Both: `"Value must be between ${min} and ${max}"`

**Template Variables:**
- `${propertyPath}`: The property path being validated
- `${min}`: The minimum value (if specified)
- `${max}`: The maximum value (if specified)
- `${value}`: The actual value being validated

**Custom Message Examples:**
```json
{
  "errorMessage": "Age must be between ${min} and ${max} years"
}

{
  "errorMessage": "Score of ${value} is outside the valid range (${min}-${max})"
}
```

### Use Cases

- Age validation
- Score/rating systems
- Quantity limits
- Price ranges
- Percentage values

## Pattern Validator

Validates strings against regular expression patterns.

### Usage

```json
{
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^[a-zA-Z0-9]+$"
    }
  }
}
```

### Parameters

- **pattern** (required): Regular expression string (JavaScript regex syntax)
- **flags** (optional): Regex flags (`"i"` for case-insensitive, `"m"` for multiline, etc.)

### Validation Logic

- Non-string values are automatically converted to strings
- `null` and `undefined` values are invalid
- Pattern matching uses JavaScript's `RegExp.test()` method
- Patterns are compiled once and cached for performance

### Examples

#### Email Validation
```json
{
  "params": {
    "pattern": "^[^@]+@[^@]+\\.[^@]+$"
  }
}
```

```javascript
// Valid
"user@example.com"        // ✓ Valid
"test.email@domain.co.uk" // ✓ Valid
"name+tag@site.org"       // ✓ Valid

// Invalid
"invalid-email"           // ✗ Invalid
"@domain.com"             // ✗ Invalid
"user@"                   // ✗ Invalid
""                        // ✗ Invalid
```

#### Phone Number (US Format)
```json
{
  "params": {
    "pattern": "^\\+?1?[-.\\s]?\\(?[0-9]{3}\\)?[-.\\s]?[0-9]{3}[-.\\s]?[0-9]{4}$"
  }
}
```

```javascript
// Valid
"(555) 123-4567"          // ✓ Valid
"555-123-4567"            // ✓ Valid
"+1 555 123 4567"         // ✓ Valid
"5551234567"              // ✓ Valid

// Invalid
"123-456"                 // ✗ Invalid (too short)
"555-123-456789"          // ✗ Invalid (too long)
"abc-def-ghij"            // ✗ Invalid (not numeric)
```

#### Alphanumeric Only
```json
{
  "params": {
    "pattern": "^[a-zA-Z0-9]+$"
  }
}
```

```javascript
// Valid
"abc123"                  // ✓ Valid
"TEST456"                 // ✓ Valid
"user1"                   // ✓ Valid

// Invalid
"user-name"               // ✗ Invalid (contains hyphen)
"test@123"                // ✗ Invalid (contains @)
"hello world"             // ✗ Invalid (contains space)
```

#### Case-Insensitive Matching
```json
{
  "params": {
    "pattern": "^(yes|no)$",
    "flags": "i"
  }
}
```

```javascript
// Valid
"yes"                     // ✓ Valid
"YES"                     // ✓ Valid
"No"                      // ✓ Valid
"NO"                      // ✓ Valid

// Invalid
"maybe"                   // ✗ Invalid
"y"                       // ✗ Invalid
""                        // ✗ Invalid
```

### Error Messages

**Default:** `"Value does not match required pattern"`

**Template Variables:**
- `${propertyPath}`: The property path being validated
- `${pattern}`: The regex pattern
- `${value}`: The actual value being validated

**Custom Message Examples:**
```json
{
  "errorMessage": "Please enter a valid email address"
}

{
  "errorMessage": "${propertyPath} must contain only letters and numbers"
}

{
  "errorMessage": "Phone number format is invalid. Expected: (555) 123-4567"
}
```

### Use Cases

- Email format validation
- Phone number formatting
- Username/password requirements
- URL validation
- Custom format enforcement

## Length Validator

Validates the length of strings or arrays.

### Usage

```json
{
  "validator": {
    "type": "built-in",
    "name": "length",
    "params": {
      "min": 3,
      "max": 50
    }
  }
}
```

### Parameters

- **min** (optional): Minimum length (inclusive)
- **max** (optional): Maximum length (inclusive)

At least one parameter must be provided.

### Validation Logic

- Works with strings and arrays
- `null` and `undefined` values are invalid
- Other types are converted to strings before length check
- Length comparison is inclusive (length can equal min/max)

### Examples

#### String Length
```json
{
  "params": { "min": 3, "max": 10 }
}
```

```javascript
// Valid
"abc"                     // ✓ Valid (length 3)
"hello"                   // ✓ Valid (length 5)
"1234567890"              // ✓ Valid (length 10)

// Invalid
"ab"                      // ✗ Invalid (length 2)
"12345678901"             // ✗ Invalid (length 11)
""                        // ✗ Invalid (length 0)
```

#### Array Length
```json
{
  "params": { "min": 1, "max": 5 }
}
```

```javascript
// Valid
["a"]                     // ✓ Valid (length 1)
[1, 2, 3]                 // ✓ Valid (length 3)
["a", "b", "c", "d", "e"] // ✓ Valid (length 5)

// Invalid
[]                        // ✗ Invalid (length 0)
[1, 2, 3, 4, 5, 6]        // ✗ Invalid (length 6)
```

#### Minimum Length Only
```json
{
  "params": { "min": 8 }
}
```

```javascript
// Valid (passwords)
"password123"             // ✓ Valid (length 11)
"12345678"                // ✓ Valid (length 8)

// Invalid
"pass"                    // ✗ Invalid (length 4)
"1234567"                 // ✗ Invalid (length 7)
```

#### Maximum Length Only
```json
{
  "params": { "max": 255 }
}
```

```javascript
// Valid (database field limits)
"Short text"              // ✓ Valid
"A".repeat(255)           // ✓ Valid (exactly 255 chars)

// Invalid
"A".repeat(256)           // ✗ Invalid (256 chars)
```

### Error Messages

**Default:**
- Min only: `"Length must be at least ${min}"`
- Max only: `"Length must be at most ${max}"`
- Both: `"Length must be between ${min} and ${max}"`

**Template Variables:**
- `${propertyPath}`: The property path being validated
- `${min}`: The minimum length (if specified)
- `${max}`: The maximum length (if specified)
- `${length}`: The actual length of the value

**Custom Message Examples:**
```json
{
  "errorMessage": "Password must be at least ${min} characters long"
}

{
  "errorMessage": "Description cannot exceed ${max} characters (currently ${length})"
}

{
  "errorMessage": "Name must be between ${min} and ${max} characters"
}
```

### Use Cases

- Password length requirements
- Text field limits
- Array size validation
- Username constraints
- Description length limits

## Common Patterns

### Email Validation

```json
{
  "name": "Email Format",
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
    }
  },
  "errorMessage": "Please enter a valid email address"
}
```

### Strong Password

```json
{
  "name": "Strong Password",
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$"
    }
  },
  "errorMessage": "Password must contain at least 8 characters with uppercase, lowercase, number, and special character"
}
```

### URL Validation

```json
{
  "name": "URL Format",
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^https?:\\/\\/(www\\.)?[-a-zA-Z0-9@:%._\\+~#=]{1,256}\\.[a-zA-Z0-9()]{1,6}\\b([-a-zA-Z0-9()@:%_\\+.~#?&//=]*)$"
    }
  },
  "errorMessage": "Please enter a valid URL (e.g., https://example.com)"
}
```

### Credit Card Number

```json
{
  "name": "Credit Card Number",
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^[0-9]{13,19}$"
    }
  },
  "errorMessage": "Credit card number must be 13-19 digits"
}
```

### Postal Code (US)

```json
{
  "name": "US Postal Code",
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": {
      "pattern": "^[0-9]{5}(-[0-9]{4})?$"
    }
  },
  "errorMessage": "Please enter a valid US postal code (e.g., 12345 or 12345-6789)"
}
```

## Validator Combinations

### Complete Field Validation

Combine multiple validators for comprehensive validation:

```json
[
  {
    "name": "Email Required",
    "priority": 1,
    "severity": "error",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "required"
    }
  },
  {
    "name": "Email Type",
    "priority": 2,
    "severity": "error",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "type",
      "params": { "expectedType": "string" }
    }
  },
  {
    "name": "Email Format",
    "priority": 3,
    "severity": "error",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "pattern",
      "params": {
        "pattern": "^[^@]+@[^@]+\\.[^@]+$"
      }
    }
  },
  {
    "name": "Email Length",
    "priority": 4,
    "severity": "warning",
    "targetProperties": ["email"],
    "validator": {
      "type": "built-in",
      "name": "length",
      "params": { "max": 254 }
    }
  }
]
```

### Age Validation Chain

```json
[
  {
    "name": "Age Required",
    "priority": 1,
    "severity": "error",
    "targetProperties": ["age"],
    "validator": {
      "type": "built-in",
      "name": "required"
    }
  },
  {
    "name": "Age Type",
    "priority": 2,
    "severity": "error",
    "targetProperties": ["age"],
    "validator": {
      "type": "built-in",
      "name": "type",
      "params": { "expectedType": "number" }
    }
  },
  {
    "name": "Age Range",
    "priority": 3,
    "severity": "error",
    "targetProperties": ["age"],
    "validator": {
      "type": "built-in",
      "name": "range",
      "params": { "min": 0, "max": 150 }
    }
  }
]
```

## Error Codes

Each built-in validator returns specific error codes for programmatic handling:

| Validator | Error Code | Description |
|-----------|------------|-------------|
| required | `REQUIRED_FIELD_MISSING` | Value is null, undefined, or empty |
| type | `INVALID_TYPE` | Value type doesn't match expected type |
| range | `VALUE_OUT_OF_RANGE` | Numeric value outside specified range |
| pattern | `PATTERN_MISMATCH` | String doesn't match regex pattern |
| length | `INVALID_LENGTH` | String/array length outside specified range |

### Using Error Codes

```javascript
// Handle specific validation errors
if (validationResult.errors.some(error => error.code === 'REQUIRED_FIELD_MISSING')) {
  // Handle missing required fields
}

if (validationResult.errors.some(error => error.code === 'PATTERN_MISMATCH')) {
  // Handle format validation failures
}
```

## Performance Notes

### Optimization Tips

1. **Use Built-ins First**: Built-in validators are optimized and faster than custom expressions
2. **Pattern Caching**: Regex patterns are compiled once and cached
3. **Early Termination**: Validation stops on first error for error-severity rules
4. **Type Checking**: Type validation is very fast using native JavaScript operators

### Performance Comparison

```javascript
// Fast (built-in validator)
{
  "validator": {
    "type": "built-in",
    "name": "pattern",
    "params": { "pattern": "^[^@]+@[^@]+\\.[^@]+$" }
  }
}

// Slower (custom expression)
{
  "validator": {
    "type": "custom",
    "expression": "/^[^@]+@[^@]+\\.[^@]+$/.test(instance.email)"
  }
}
```

### Memory Usage

- Built-in validators have minimal memory overhead
- Regex patterns are cached to avoid recompilation
- Parameter validation occurs once during rule creation

### Benchmarks

Typical performance for 1000 validations:

| Validator | Time (ms) | Memory (KB) |
|-----------|-----------|-------------|
| required | 0.5 | 1 |
| type | 0.8 | 1 |
| range | 1.2 | 1 |
| pattern | 2.5 | 5 |
| length | 1.0 | 1 |

*Note: Actual performance varies based on data complexity and system resources.*
# Expression Writing Guide

This guide teaches you how to write custom JavaScript expressions for validation rules in the Instance Validation System.

## Table of Contents

- [Introduction](#introduction)
- [Expression Basics](#expression-basics)
- [Context Variables](#context-variables)
- [Utility Functions](#utility-functions)
- [Common Patterns](#common-patterns)
- [Advanced Techniques](#advanced-techniques)
- [Security Considerations](#security-considerations)
- [Performance Tips](#performance-tips)
- [Debugging Expressions](#debugging-expressions)
- [Examples](#examples)

## Introduction

Custom expressions allow you to implement complex validation logic that goes beyond built-in validators. Expressions are JavaScript code that runs in a secure sandbox environment.

### When to Use Expressions

**Use custom expressions for:**
- Cross-field validation
- Complex business logic
- Conditional validation
- Dynamic calculations
- Multi-step validation

**Use built-in validators for:**
- Simple type checking
- Pattern matching
- Range validation
- Required field checks

### Expression Requirements

- Must return a boolean value (`true` = valid, `false` = invalid)
- Must complete within 100ms timeout
- Cannot access external APIs or file system
- Cannot use `require()` or `import`
- Cannot modify global state

## Expression Basics

### Simple Expression

```javascript
{
  "validator": {
    "type": "custom",
    "expression": "instance.age >= 18"
  }
}
```

### Multi-Line Expression

```javascript
{
  "validator": {
    "type": "custom",
    "expression": `
      const age = instance.age;
      const hasParentalConsent = instance.parentalConsent;
      return age >= 18 || (age >= 13 && hasParentalConsent);
    `
  }
}
```

### Return Value

Expressions must return a boolean:

```javascript
// ✓ Correct
"instance.age >= 18"

// ✓ Correct
"return instance.age >= 18"

// ✗ Incorrect (returns number)
"instance.age"

// ✗ Incorrect (returns string)
"'valid'"
```

## Context Variables

### instance

The current instance data being validated.

```javascript
// Access top-level properties
instance.name
instance.email
instance.age

// Access nested properties
instance.address.city
instance.profile.preferences.theme

// Access array elements
instance.tags[0]
instance.items.length
```

### originalInstance

The original instance data before updates (only available for update operations).

```javascript
// Check if a value changed
instance.email !== originalInstance.email

// Validate based on original state
originalInstance.status === 'active' && instance.status === 'inactive'

// Calculate differences
instance.balance - originalInstance.balance <= 1000
```

### operation

The current operation type: `"create"`, `"update"`, `"delete"`, or `"state_transition"`.

```javascript
// Different validation for create vs update
operation === 'create' ? instance.password !== null : true

// Require approval for updates
operation === 'update' && instance.requiresApproval

// Prevent deletion of active items
operation === 'delete' && instance.status !== 'active'
```

### context

Additional context data including state information.

```javascript
// Access current state (for state transitions)
context.currentState === 'draft'

// Access target state (for state transitions)
context.targetState === 'published'

// Access custom metadata
context.metadata.userId === instance.ownerId
```

### utils

Utility functions for common validation tasks (see [Utility Functions](#utility-functions)).

```javascript
// Check if value is empty
utils.isEmpty(instance.description)

// Validate email format
utils.isEmail(instance.email)

// Check numeric range
utils.inRange(instance.age, 18, 65)
```

## Utility Functions

### utils.isEmpty(value)

Checks if a value is empty (null, undefined, empty string, or whitespace).

```javascript
// Returns true for empty values
utils.isEmpty(null)           // true
utils.isEmpty(undefined)      // true
utils.isEmpty("")             // true
utils.isEmpty("   ")          // true

// Returns false for non-empty values
utils.isEmpty("hello")        // false
utils.isEmpty(0)              // false
utils.isEmpty(false)          // false
utils.isEmpty([])             // false
```

**Usage:**
```javascript
// Require description only if type is 'detailed'
instance.type !== 'detailed' || !utils.isEmpty(instance.description)
```

### utils.isEmail(value)

Validates email format using a comprehensive regex pattern.

```javascript
// Valid emails
utils.isEmail("user@example.com")           // true
utils.isEmail("test.user@domain.co.uk")     // true
utils.isEmail("name+tag@site.org")          // true

// Invalid emails
utils.isEmail("invalid-email")              // false
utils.isEmail("@domain.com")                // false
utils.isEmail("user@")                      // false
```

**Usage:**
```javascript
// Validate email if provided
utils.isEmpty(instance.email) || utils.isEmail(instance.email)
```

### utils.isUrl(value)

Validates URL format (http/https).

```javascript
// Valid URLs
utils.isUrl("https://example.com")          // true
utils.isUrl("http://site.org/path")         // true
utils.isUrl("https://sub.domain.com:8080")  // true

// Invalid URLs
utils.isUrl("not-a-url")                    // false
utils.isUrl("ftp://example.com")            // false
utils.isUrl("example.com")                  // false
```

**Usage:**
```javascript
// Validate website URL if provided
!instance.website || utils.isUrl(instance.website)
```

### utils.matches(value, pattern)

Tests a string against a regular expression pattern.

```javascript
// Phone number validation
utils.matches(instance.phone, /^\+?1?[-.\\s]?\\(?[0-9]{3}\\)?[-.\\s]?[0-9]{3}[-.\\s]?[0-9]{4}$/)

// Alphanumeric only
utils.matches(instance.username, /^[a-zA-Z0-9]+$/)

// Strong password
utils.matches(instance.password, /^(?=.*[a-z])(?=.*[A-Z])(?=.*\\d)(?=.*[@$!%*?&])[A-Za-z\\d@$!%*?&]{8,}$/)
```

**Usage:**
```javascript
// Validate username format
utils.matches(instance.username, /^[a-zA-Z][a-zA-Z0-9_]{2,19}$/)
```

### utils.inRange(value, min, max)

Checks if a numeric value is within a specified range (inclusive).

```javascript
// Age validation
utils.inRange(instance.age, 18, 65)         // true if 18 <= age <= 65

// Percentage validation
utils.inRange(instance.discount, 0, 100)    // true if 0 <= discount <= 100

// Temperature validation
utils.inRange(instance.temp, -40, 50)       // true if -40 <= temp <= 50
```

**Usage:**
```javascript
// Validate score is between 0 and 100
utils.inRange(instance.score, 0, 100)
```

## Common Patterns

### Cross-Field Validation

Validate relationships between multiple fields:

```javascript
// Password confirmation
instance.password === instance.confirmPassword

// Date range validation
new Date(instance.startDate) < new Date(instance.endDate)

// Conditional requirements
instance.shippingMethod !== 'pickup' || instance.address !== null

// Dependent fields
!instance.hasDiscount || (instance.discountCode && instance.discountAmount)
```

### Conditional Validation

Apply validation based on conditions:

```javascript
// Require field based on type
instance.type !== 'premium' || instance.premiumFeatures !== null

// Validate based on status
instance.status !== 'published' || (instance.title && instance.content)

// Age-based requirements
instance.age >= 18 || instance.parentalConsent === true

// Country-specific validation
instance.country !== 'US' || utils.matches(instance.postalCode, /^[0-9]{5}(-[0-9]{4})?$/)
```

### Array Validation

Validate array contents and structure:

```javascript
// Array length
Array.isArray(instance.tags) && instance.tags.length >= 1 && instance.tags.length <= 10

// All elements match condition
instance.items.every(item => item.quantity > 0)

// At least one element matches
instance.permissions.some(perm => perm === 'admin' || perm === 'owner')

// No duplicates
new Set(instance.emails).size === instance.emails.length

// Array sum validation
instance.percentages.reduce((sum, val) => sum + val, 0) === 100
```

### Nested Object Validation

Validate nested structures:

```javascript
// Required nested fields
instance.address && instance.address.street && instance.address.city && instance.address.postalCode

// Nested conditional validation
!instance.billing || (instance.billing.cardNumber && instance.billing.expiryDate)

// Deep property access
instance.user && instance.user.profile && instance.user.profile.verified === true

// Multiple levels
instance.company && instance.company.address && instance.company.address.country === 'US'
```

### String Validation

Advanced string validation:

```javascript
// Minimum length with trim
instance.name && instance.name.trim().length >= 3

// Contains specific substring
instance.description && instance.description.includes('important')

// Starts/ends with
instance.code && instance.code.startsWith('PRE-') && instance.code.endsWith('-SUF')

// Case-insensitive comparison
instance.status && instance.status.toLowerCase() === 'active'

// Word count
instance.content && instance.content.split(/\\s+/).length >= 100
```

### Numeric Validation

Advanced numeric validation:

```javascript
// Integer check
Number.isInteger(instance.quantity)

// Positive number
instance.amount > 0

// Multiple of value
instance.price % 0.01 === 0  // Two decimal places

// Within percentage
Math.abs(instance.actual - instance.expected) / instance.expected <= 0.1  // Within 10%

// Sum validation
instance.subtotal + instance.tax === instance.total
```

### Date Validation

Working with dates:

```javascript
// Future date
new Date(instance.expiryDate) > new Date()

// Past date
new Date(instance.birthDate) < new Date()

// Date range
const start = new Date(instance.startDate);
const end = new Date(instance.endDate);
start < end && end < new Date()

// Age calculation
const age = (new Date() - new Date(instance.birthDate)) / (1000 * 60 * 60 * 24 * 365);
age >= 18

// Business days
const days = (new Date(instance.dueDate) - new Date()) / (1000 * 60 * 60 * 24);
days >= 5
```

## Advanced Techniques

### Complex Business Logic

```javascript
{
  "expression": `
    // Calculate membership tier
    const membershipYears = (new Date() - new Date(instance.memberSince)) / (1000 * 60 * 60 * 24 * 365);
    const totalSpent = instance.orders.reduce((sum, order) => sum + order.total, 0);
    
    // Determine eligibility
    const isGoldEligible = membershipYears >= 2 && totalSpent >= 10000;
    const isSilverEligible = membershipYears >= 1 && totalSpent >= 5000;
    
    // Validate tier assignment
    if (instance.tier === 'gold') {
      return isGoldEligible;
    } else if (instance.tier === 'silver') {
      return isSilverEligible;
    } else {
      return true;  // Bronze tier has no requirements
    }
  `
}
```

### State Machine Validation

```javascript
{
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
    
    // Check if transition is valid
    if (!validTransitions[currentState]) {
      return false;
    }
    
    if (!validTransitions[currentState].includes(targetState)) {
      return false;
    }
    
    // Additional conditions for specific transitions
    if (currentState === 'review' && targetState === 'approved') {
      return instance.reviewScore >= 80;
    }
    
    if (currentState === 'approved' && targetState === 'published') {
      return instance.title && instance.content && instance.author;
    }
    
    return true;
  `
}
```

### Dynamic Validation Rules

```javascript
{
  "expression": `
    // Get validation rules based on entity type
    const rules = {
      'user': () => instance.email && instance.name,
      'company': () => instance.companyName && instance.taxId,
      'product': () => instance.sku && instance.price > 0
    };
    
    const validator = rules[instance.type];
    return validator ? validator() : false;
  `
}
```

### Aggregate Validation

```javascript
{
  "expression": `
    // Validate order totals
    const itemsTotal = instance.items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    
    const expectedTotal = itemsTotal + instance.shipping + instance.tax;
    const actualTotal = instance.total;
    
    // Allow for small rounding differences
    return Math.abs(expectedTotal - actualTotal) < 0.01;
  `
}
```

## Security Considerations

### Sandbox Restrictions

Expressions run in a secure sandbox with the following restrictions:

**Blocked:**
- File system access (`fs`, `path`)
- Network access (`http`, `https`, `fetch`)
- Process access (`process`, `child_process`)
- Module loading (`require`, `import`)
- Global object modification
- Infinite loops (100ms timeout)

**Allowed:**
- Standard JavaScript operations
- Math operations
- String manipulation
- Array/Object operations
- Date operations
- Regular expressions

### Safe Practices

```javascript
// ✓ Safe: Direct property access
instance.email

// ✓ Safe: Standard operations
instance.age >= 18

// ✓ Safe: Array methods
instance.items.every(item => item.price > 0)

// ✗ Unsafe: Attempting to access process
process.env.SECRET_KEY  // Blocked by sandbox

// ✗ Unsafe: Attempting network access
fetch('https://api.example.com')  // Blocked by sandbox

// ✗ Unsafe: Attempting file access
require('fs')  // Blocked by sandbox
```

### Input Validation

Always validate inputs before using them:

```javascript
// ✓ Good: Check for null/undefined
instance.email && utils.isEmail(instance.email)

// ✓ Good: Type checking
typeof instance.age === 'number' && instance.age >= 18

// ✓ Good: Array validation
Array.isArray(instance.tags) && instance.tags.length > 0

// ✗ Bad: No null check
instance.email.includes('@')  // Crashes if email is null

// ✗ Bad: No type check
instance.age >= 18  // May behave unexpectedly if age is string
```

## Performance Tips

### Optimization Strategies

1. **Keep expressions simple**: Complex logic is slower
2. **Avoid expensive operations**: Minimize loops and recursion
3. **Cache calculations**: Store intermediate results
4. **Use early returns**: Exit as soon as result is known
5. **Prefer built-in validators**: They're optimized

### Performance Examples

```javascript
// ✓ Fast: Simple comparison
instance.age >= 18

// ✓ Fast: Early return
instance.status === 'inactive' || instance.lastLogin > Date.now() - 86400000

// ⚠ Slower: Complex calculation
instance.items.reduce((sum, item) => sum + item.price * item.quantity, 0) > 1000

// ⚠ Slower: Multiple array operations
instance.tags.filter(tag => tag.length > 3).map(tag => tag.toLowerCase()).includes('important')

// ✓ Optimized: Single pass
instance.tags.some(tag => tag.length > 3 && tag.toLowerCase() === 'important')
```

### Caching Results

```javascript
{
  "expression": `
    // Cache expensive calculations
    const membershipYears = (new Date() - new Date(instance.memberSince)) / (1000 * 60 * 60 * 24 * 365);
    const totalSpent = instance.orders.reduce((sum, order) => sum + order.total, 0);
    
    // Use cached values
    return membershipYears >= 2 && totalSpent >= 10000;
  `
}
```

## Debugging Expressions

### Common Errors

#### Syntax Errors

```javascript
// ✗ Error: Missing closing parenthesis
instance.age >= 18 && (instance.verified

// ✓ Fixed
instance.age >= 18 && instance.verified

// ✗ Error: Invalid operator
instance.age => 18

// ✓ Fixed
instance.age >= 18
```

#### Type Errors

```javascript
// ✗ Error: Cannot read property of null
instance.address.city

// ✓ Fixed: Check for null
instance.address && instance.address.city

// ✗ Error: Not a function
instance.tags.includes('important')  // If tags is not an array

// ✓ Fixed: Check type
Array.isArray(instance.tags) && instance.tags.includes('important')
```

#### Logic Errors

```javascript
// ✗ Wrong: Always true
instance.age >= 18 || instance.age < 18

// ✓ Correct: Meaningful condition
instance.age >= 18

// ✗ Wrong: Incorrect operator precedence
instance.type === 'premium' || 'gold' && instance.verified

// ✓ Correct: Use parentheses
(instance.type === 'premium' || instance.type === 'gold') && instance.verified
```

### Testing Expressions

Test expressions with various inputs:

```javascript
// Test with valid data
{
  "instance": {
    "age": 25,
    "email": "user@example.com",
    "verified": true
  }
}

// Test with invalid data
{
  "instance": {
    "age": 15,
    "email": "invalid-email",
    "verified": false
  }
}

// Test with edge cases
{
  "instance": {
    "age": null,
    "email": "",
    "verified": undefined
  }
}

// Test with boundary values
{
  "instance": {
    "age": 18,  // Exactly at minimum
    "email": "a@b.c",  // Shortest valid email
    "verified": true
  }
}
```

### Debugging Tips

1. **Start simple**: Begin with basic logic and add complexity
2. **Test incrementally**: Validate each part of the expression
3. **Use console logs**: Add temporary logging (removed in production)
4. **Check error messages**: Read validation error details
5. **Validate inputs**: Ensure data types are correct

## Examples

### User Registration Validation

```javascript
{
  "name": "Complete Registration",
  "expression": `
    // Check required fields
    const hasEmail = instance.email && utils.isEmail(instance.email);
    const hasPassword = instance.password && instance.password.length >= 8;
    const hasName = instance.name && instance.name.trim().length >= 2;
    const acceptedTerms = instance.acceptedTerms === true;
    
    // Age verification
    const age = instance.birthDate ? 
      (new Date() - new Date(instance.birthDate)) / (1000 * 60 * 60 * 24 * 365) : 
      0;
    const isOldEnough = age >= 13;
    
    // Parental consent for minors
    const needsConsent = age < 18;
    const hasConsent = needsConsent ? instance.parentalConsent === true : true;
    
    return hasEmail && hasPassword && hasName && acceptedTerms && isOldEnough && hasConsent;
  `
}
```

### Order Validation

```javascript
{
  "name": "Order Validation",
  "expression": `
    // Validate items
    if (!Array.isArray(instance.items) || instance.items.length === 0) {
      return false;
    }
    
    // Check each item
    const validItems = instance.items.every(item => {
      return item.productId && 
             item.quantity > 0 && 
             item.quantity <= 100 &&
             item.price > 0;
    });
    
    if (!validItems) {
      return false;
    }
    
    // Validate totals
    const itemsTotal = instance.items.reduce((sum, item) => {
      return sum + (item.price * item.quantity);
    }, 0);
    
    const expectedTotal = itemsTotal + (instance.shipping || 0) + (instance.tax || 0);
    const totalMatches = Math.abs(expectedTotal - instance.total) < 0.01;
    
    // Validate shipping for physical products
    const hasPhysicalItems = instance.items.some(item => item.type === 'physical');
    const hasShippingAddress = instance.shippingAddress && 
                               instance.shippingAddress.street &&
                               instance.shippingAddress.city &&
                               instance.shippingAddress.postalCode;
    
    const shippingValid = !hasPhysicalItems || hasShippingAddress;
    
    return totalMatches && shippingValid;
  `
}
```

### Content Publishing Validation

```javascript
{
  "name": "Publishing Requirements",
  "expression": `
    // Basic requirements
    const hasTitle = instance.title && instance.title.trim().length >= 5;
    const hasContent = instance.content && instance.content.trim().length >= 100;
    const hasAuthor = instance.authorId !== null;
    
    // SEO requirements
    const hasMetaDescription = instance.metaDescription && 
                               instance.metaDescription.length >= 120 &&
                               instance.metaDescription.length <= 160;
    const hasKeywords = Array.isArray(instance.keywords) && 
                        instance.keywords.length >= 3;
    
    // Image requirements
    const hasFeaturedImage = instance.featuredImage && 
                             utils.isUrl(instance.featuredImage);
    
    // Category requirements
    const hasCategory = instance.category && instance.category.length > 0;
    
    // All requirements must be met for publishing
    return hasTitle && 
           hasContent && 
           hasAuthor && 
           hasMetaDescription && 
           hasKeywords && 
           hasFeaturedImage && 
           hasCategory;
  `
}
```

### Financial Transaction Validation

```javascript
{
  "name": "Transaction Validation",
  "expression": `
    // Amount validation
    const validAmount = typeof instance.amount === 'number' && 
                        instance.amount > 0 && 
                        instance.amount <= 100000;
    
    // Account validation
    const hasFromAccount = instance.fromAccount && instance.fromAccount.length > 0;
    const hasToAccount = instance.toAccount && instance.toAccount.length > 0;
    const differentAccounts = instance.fromAccount !== instance.toAccount;
    
    // Balance check (if available)
    const sufficientBalance = !instance.fromAccountBalance || 
                              instance.fromAccountBalance >= instance.amount;
    
    // Transaction limits
    const withinDailyLimit = !instance.dailyTransactionTotal || 
                             (instance.dailyTransactionTotal + instance.amount) <= 50000;
    
    // Fraud checks
    const notFlagged = instance.fraudScore === undefined || instance.fraudScore < 0.8;
    const verifiedUser = instance.userVerified === true;
    
    // Large transaction requirements
    const largeTransaction = instance.amount > 10000;
    const hasApproval = !largeTransaction || instance.managerApproval === true;
    
    return validAmount && 
           hasFromAccount && 
           hasToAccount && 
           differentAccounts && 
           sufficientBalance && 
           withinDailyLimit && 
           notFlagged && 
           verifiedUser && 
           hasApproval;
  `
}
```

This guide provides comprehensive coverage of expression writing. For more examples and patterns, see the Rule Definition Guide and API Reference documentation.
# Troubleshooting Guide

This guide helps you diagnose and resolve common issues with the Instance Validation System.

## Table of Contents

- [Quick Diagnostics](#quick-diagnostics)
- [Common Issues](#common-issues)
- [Validation Errors](#validation-errors)
- [Performance Issues](#performance-issues)
- [Rule Management Problems](#rule-management-problems)
- [Expression Debugging](#expression-debugging)
- [API Integration Issues](#api-integration-issues)
- [System Configuration](#system-configuration)
- [Monitoring and Logging](#monitoring-and-logging)
- [Getting Help](#getting-help)

## Quick Diagnostics

### Health Check

Run this quick health check to verify system status:

```bash
# Check if validation system is running
curl -X GET /api/validation/rules

# Test basic validation
curl -X POST /api/validation/validate \
  -H "Content-Type: application/json" \
  -d '{"operation": "create", "instance": {"test": "value"}}'

# Check rule creation
curl -X POST /api/validation/rules/validate \
  -H "Content-Type: application/json" \
  -d '{"name": "Test Rule", "targetProperties": ["test"], "validator": {"type": "built-in", "name": "required"}}'
```

### System Status

Check these key indicators:

1. **API Endpoints**: All validation endpoints respond
2. **Rule Storage**: Rules can be created and retrieved
3. **Expression Evaluation**: Custom expressions execute without errors
4. **Performance**: Validation completes within 100ms
5. **Error Handling**: Invalid requests return proper error responses

## Common Issues

### Issue: Validation Always Fails

**Symptoms:**
- All validation requests return errors
- Rules appear to be configured correctly
- No obvious syntax errors

**Possible Causes:**

1. **Rules are disabled**
   ```bash
   # Check rule status
   curl -X GET /api/validation/rules | jq '.[] | {id, name, enabled}'
   ```
   
   **Solution:** Enable rules
   ```bash
   curl -X PATCH /api/validation/rules/{ruleId}/status \
     -H "Content-Type: application/json" \
     -d '{"enabled": true}'
   ```

2. **Property path mismatch**
   ```json
   // Rule targets "email" but instance has "emailAddress"
   {
     "targetProperties": ["email"],
     "instance": {"emailAddress": "user@example.com"}
   }
   ```
   
   **Solution:** Update rule or instance property names

3. **Type mismatch in expressions**
   ```javascript
   // Expression expects number but gets string
   instance.age >= 18  // Fails if age is "25" (string)
   ```
   
   **Solution:** Add type checking
   ```javascript
   typeof instance.age === 'number' && instance.age >= 18
   ```

### Issue: Validation Takes Too Long

**Symptoms:**
- Validation requests timeout
- Response times exceed 100ms
- System becomes unresponsive

**Possible Causes:**

1. **Complex expressions**
   ```javascript
   // Expensive operation in expression
   instance.items.map(item => 
     item.tags.filter(tag => 
       tag.toLowerCase().includes('expensive')
     )
   ).flat().length > 0
   ```
   
   **Solution:** Optimize expression
   ```javascript
   // More efficient version
   instance.items.some(item => 
     item.tags.some(tag => 
       tag.toLowerCase().includes('expensive')
     )
   )
   ```

2. **Too many rules**
   - Check rule count: `curl -X GET /api/validation/rules | jq 'length'`
   - Consider rule consolidation or prioritization

3. **Large data sets**
   - Validate smaller chunks of data
   - Use incremental validation for updates

### Issue: Rules Not Executing

**Symptoms:**
- Validation passes but rules should have failed
- `executedRules` array is empty or missing expected rules
- No validation errors when there should be

**Diagnostic Steps:**

1. **Check rule conditions**
   ```json
   {
     "conditions": {
       "type": "operation",
       "operations": ["create"]  // Only runs for create operations
     }
   }
   ```

2. **Verify target properties**
   ```json
   {
     "targetProperties": ["email"],  // Only runs if instance has email property
     "instance": {"name": "John"}    // No email property = rule skipped
   }
   ```

3. **Check rule priority and severity**
   ```json
   {
     "priority": 999,     // Very low priority
     "severity": "warning" // Doesn't block operations
   }
   ```

**Solutions:**
- Update rule conditions to match your use case
- Ensure target properties exist in instance data
- Adjust rule priority and severity as needed

### Issue: Expression Evaluation Errors

**Symptoms:**
- Validation fails with "Expression evaluation error"
- Rules with custom expressions don't work
- Inconsistent validation results

**Common Expression Errors:**

1. **Null reference errors**
   ```javascript
   // ✗ Error: Cannot read property 'city' of null
   instance.address.city
   
   // ✓ Solution: Check for null
   instance.address && instance.address.city
   ```

2. **Type errors**
   ```javascript
   // ✗ Error: includes is not a function
   instance.tags.includes('important')  // If tags is not an array
   
   // ✓ Solution: Check type
   Array.isArray(instance.tags) && instance.tags.includes('important')
   ```

3. **Syntax errors**
   ```javascript
   // ✗ Error: Unexpected token
   instance.age >= 18 &&  // Missing right operand
   
   // ✓ Solution: Complete expression
   instance.age >= 18 && instance.verified
   ```

4. **Return value errors**
   ```javascript
   // ✗ Error: Expression must return boolean
   instance.age  // Returns number
   
   // ✓ Solution: Return boolean
   instance.age >= 18
   ```

## Validation Errors

### Understanding Error Messages

Validation errors follow this structure:

```json
{
  "ruleId": "rule_123",
  "ruleName": "Email Required",
  "propertyPath": "email",
  "message": "Email is required",
  "code": "REQUIRED_FIELD_MISSING",
  "severity": "error"
}
```

### Common Error Codes

| Code | Meaning | Solution |
|------|---------|----------|
| `REQUIRED_FIELD_MISSING` | Required field is null/empty | Provide value for required field |
| `INVALID_TYPE` | Value type doesn't match expected | Convert value to correct type |
| `VALUE_OUT_OF_RANGE` | Number outside allowed range | Adjust value to be within range |
| `PATTERN_MISMATCH` | String doesn't match regex | Fix string format |
| `INVALID_LENGTH` | String/array wrong length | Adjust length to meet requirements |
| `EXPRESSION_ERROR` | Custom expression failed | Fix expression syntax/logic |
| `VALIDATION_TIMEOUT` | Validation took too long | Optimize rules or reduce data size |

### Debugging Validation Failures

1. **Check individual rules**
   ```bash
   # Test specific rule
   curl -X POST /api/validation/validate \
     -H "Content-Type: application/json" \
     -d '{
       "operation": "create",
       "instance": {"email": "test@example.com"},
       "ruleIds": ["rule_email_format"]
     }'
   ```

2. **Validate rule definition**
   ```bash
   # Check if rule definition is valid
   curl -X POST /api/validation/rules/validate \
     -H "Content-Type: application/json" \
     -d '{"name": "Test", "targetProperties": ["email"], "validator": {...}}'
   ```

3. **Test with minimal data**
   ```bash
   # Start with simple instance
   curl -X POST /api/validation/validate \
     -H "Content-Type: application/json" \
     -d '{"operation": "create", "instance": {}}'
   ```

## Performance Issues

### Identifying Performance Problems

1. **Monitor validation timing**
   ```javascript
   const start = Date.now();
   const result = await validationEngine.validate(context);
   const duration = Date.now() - start;
   console.log(`Validation took ${duration}ms`);
   ```

2. **Check rule execution frequency**
   ```javascript
   const stats = logger.getStatistics();
   console.log('Rule execution frequency:', stats.ruleExecutionFrequency);
   ```

3. **Profile expression evaluation**
   ```javascript
   const expressionMetrics = logger.getRecentExpressionErrors();
   console.log('Slow expressions:', expressionMetrics.filter(m => m.duration > 50));
   ```

### Performance Optimization

1. **Optimize rule priority**
   ```json
   // Put fast, likely-to-fail rules first
   [
     {"name": "Required Check", "priority": 1},
     {"name": "Type Check", "priority": 2},
     {"name": "Complex Business Logic", "priority": 10}
   ]
   ```

2. **Use built-in validators**
   ```json
   // ✓ Fast: Built-in validator
   {"validator": {"type": "built-in", "name": "required"}}
   
   // ✗ Slower: Custom expression
   {"validator": {"type": "custom", "expression": "instance.field != null"}}
   ```

3. **Optimize expressions**
   ```javascript
   // ✗ Slow: Multiple array operations
   instance.items.filter(i => i.active).map(i => i.price).reduce((a, b) => a + b, 0) > 100
   
   // ✓ Fast: Single pass
   instance.items.reduce((sum, item) => sum + (item.active ? item.price : 0), 0) > 100
   ```

4. **Enable caching**
   ```javascript
   const engine = new ValidationEngine(ruleRepository, validatorRegistry, {
     enableResultCache: true,
     cacheSize: 1000
   });
   ```

### Memory Issues

1. **Monitor memory usage**
   ```bash
   # Check Node.js memory usage
   node --expose-gc --inspect your-app.js
   ```

2. **Limit cache sizes**
   ```javascript
   const logger = createLogger({
     maxExecutionMetrics: 1000,  // Reduce from default 10000
     maxRuleMetrics: 5000,       // Reduce from default 50000
     maxExpressionMetrics: 5000  // Reduce from default 50000
   });
   ```

3. **Clean up resources**
   ```javascript
   // Periodically clear caches
   setInterval(() => {
     validationEngine.clearCache();
   }, 60000); // Every minute
   ```

## Rule Management Problems

### Issue: Cannot Create Rules

**Error Messages:**
- "Rule name already exists"
- "Invalid validator definition"
- "Target properties not found in schema"

**Solutions:**

1. **Check for duplicate names**
   ```bash
   curl -X GET /api/validation/rules | jq '.[] | select(.name == "Your Rule Name")'
   ```

2. **Validate rule definition**
   ```bash
   curl -X POST /api/validation/rules/validate \
     -H "Content-Type: application/json" \
     -d '{"name": "Test Rule", "targetProperties": ["field"], "validator": {"type": "built-in", "name": "required"}}'
   ```

3. **Check schema compatibility**
   ```javascript
   // Ensure target properties exist in your data model
   const schema = {
     properties: ['name', 'email', 'age'],  // Available properties
     rule: {
       targetProperties: ['email']  // Must be in schema.properties
     }
   };
   ```

### Issue: Rules Not Updating

**Symptoms:**
- Rule changes don't take effect
- Old validation behavior persists
- Cache issues

**Solutions:**

1. **Clear rule cache**
   ```javascript
   await ruleManager.clearCache();
   ```

2. **Verify update succeeded**
   ```bash
   curl -X GET /api/validation/rules/{ruleId}
   ```

3. **Check rule versioning**
   ```javascript
   // Ensure updatedAt timestamp changed
   const rule = await ruleManager.getRule(ruleId);
   console.log('Last updated:', rule.updatedAt);
   ```

### Issue: Circular Dependencies

**Error:** "Circular dependency detected in rules"

**Diagnosis:**
```bash
# Check rule dependencies
curl -X GET /api/validation/rules | jq '.[] | {name, targetProperties}'
```

**Solution:**
1. Identify the circular dependency chain
2. Remove or modify one of the dependent rules
3. Use different target properties to break the cycle

## Expression Debugging

### Debug Mode

Enable detailed expression logging:

```javascript
const logger = createLogger({
  logLevel: LogLevel.DEBUG,
  enableConsoleOutput: true
});

const engine = new ValidationEngine(ruleRepository, validatorRegistry, {
  logger: logger
});
```

### Common Expression Issues

1. **Undefined variables**
   ```javascript
   // ✗ Error: someVariable is not defined
   instance.age > someVariable
   
   // ✓ Solution: Use available context
   instance.age > 18
   ```

2. **Async operations**
   ```javascript
   // ✗ Error: Expressions cannot be async
   await fetch('/api/check')
   
   // ✓ Solution: Use synchronous operations only
   instance.verified === true
   ```

3. **Infinite loops**
   ```javascript
   // ✗ Error: Expression timeout
   while (true) { /* infinite loop */ }
   
   // ✓ Solution: Use finite operations
   instance.items.length <= 100
   ```

### Testing Expressions

Create a test harness:

```javascript
function testExpression(expression, testCases) {
  const evaluator = new ExpressionEvaluator();
  
  testCases.forEach((testCase, index) => {
    try {
      const result = evaluator.evaluate(expression, testCase.context);
      console.log(`Test ${index + 1}: ${result === testCase.expected ? 'PASS' : 'FAIL'}`);
      if (result !== testCase.expected) {
        console.log(`  Expected: ${testCase.expected}, Got: ${result}`);
      }
    } catch (error) {
      console.log(`Test ${index + 1}: ERROR - ${error.message}`);
    }
  });
}

// Usage
testExpression('instance.age >= 18', [
  { context: { instance: { age: 20 } }, expected: true },
  { context: { instance: { age: 16 } }, expected: false },
  { context: { instance: { age: null } }, expected: false }
]);
```

## API Integration Issues

### Issue: 404 Not Found

**Possible Causes:**
1. Incorrect endpoint URL
2. Missing route configuration
3. Server not running

**Solutions:**
```bash
# Check if server is running
curl -X GET /health

# Verify correct endpoints
curl -X GET /api/validation/rules
curl -X POST /api/validation/validate
```

### Issue: 400 Bad Request

**Common Causes:**

1. **Invalid JSON**
   ```bash
   # ✗ Invalid JSON (missing quotes)
   curl -X POST /api/validation/rules -d '{name: "Test"}'
   
   # ✓ Valid JSON
   curl -X POST /api/validation/rules -d '{"name": "Test"}'
   ```

2. **Missing required fields**
   ```json
   // ✗ Missing required fields
   {"name": "Test Rule"}
   
   // ✓ Complete rule definition
   {
     "name": "Test Rule",
     "enabled": true,
     "priority": 1,
     "severity": "error",
     "targetProperties": ["field"],
     "validator": {"type": "built-in", "name": "required"}
   }
   ```

3. **Invalid field values**
   ```json
   // ✗ Invalid severity
   {"severity": "critical"}
   
   // ✓ Valid severity
   {"severity": "error"}
   ```

### Issue: 500 Internal Server Error

**Diagnostic Steps:**

1. **Check server logs**
   ```bash
   # Check application logs
   tail -f /var/log/app.log
   
   # Check system logs
   journalctl -u your-service -f
   ```

2. **Test with minimal request**
   ```bash
   curl -X GET /api/validation/rules
   ```

3. **Verify database connectivity**
   ```javascript
   // Test database connection
   try {
     await ruleRepository.listRules();
     console.log('Database connection OK');
   } catch (error) {
     console.error('Database error:', error);
   }
   ```

## System Configuration

### Environment Variables

Check required environment variables:

```bash
# Database configuration
echo $DATABASE_URL
echo $DATABASE_HOST
echo $DATABASE_PORT

# Validation configuration
echo $VALIDATION_TIMEOUT
echo $MAX_RULES_PER_PROPERTY
echo $EXPRESSION_TIMEOUT

# Logging configuration
echo $LOG_LEVEL
echo $ENABLE_METRICS
```

### Database Issues

1. **Connection problems**
   ```bash
   # Test database connectivity
   psql $DATABASE_URL -c "SELECT 1;"
   ```

2. **Missing tables**
   ```sql
   -- Check if validation_rules table exists
   SELECT table_name FROM information_schema.tables 
   WHERE table_name = 'validation_rules';
   ```

3. **Migration issues**
   ```bash
   # Run database migrations
   npm run migrate
   
   # Check migration status
   npm run migrate:status
   ```

### Configuration Validation

```javascript
// Validate system configuration
function validateConfig() {
  const required = [
    'DATABASE_URL',
    'VALIDATION_TIMEOUT',
    'EXPRESSION_TIMEOUT'
  ];
  
  const missing = required.filter(key => !process.env[key]);
  
  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }
  
  console.log('Configuration validation passed');
}
```

## Monitoring and Logging

### Enable Comprehensive Logging

```javascript
const logger = createLogger({
  logLevel: LogLevel.DEBUG,
  enableConsoleOutput: true,
  enableMetrics: true,
  customLogger: (level, message, metadata) => {
    // Send to external logging service
    console.log(JSON.stringify({ level, message, ...metadata }));
  }
});
```

### Key Metrics to Monitor

1. **Validation Performance**
   ```javascript
   const stats = logger.getStatistics();
   console.log({
     totalExecutions: stats.totalExecutions,
     successRate: stats.successfulExecutions / stats.totalExecutions,
     averageTime: stats.averageExecutionTime
   });
   ```

2. **Rule Execution Frequency**
   ```javascript
   const frequency = logger.getRuleExecutionFrequency();
   console.log('Most executed rules:', 
     Array.from(frequency.entries())
       .sort((a, b) => b[1] - a[1])
       .slice(0, 10)
   );
   ```

3. **Expression Errors**
   ```javascript
   const errors = logger.getRecentExpressionErrors(50);
   console.log('Recent expression errors:', errors);
   ```

### Health Check Endpoint

Create a comprehensive health check:

```javascript
app.get('/health', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    checks: {}
  };
  
  try {
    // Database check
    await ruleRepository.listRules({ limit: 1 });
    health.checks.database = 'ok';
  } catch (error) {
    health.checks.database = 'error';
    health.status = 'error';
  }
  
  try {
    // Validation engine check
    const result = await validationEngine.validate({
      operation: 'create',
      instance: { test: 'value' }
    });
    health.checks.validation = 'ok';
  } catch (error) {
    health.checks.validation = 'error';
    health.status = 'error';
  }
  
  // Performance check
  const stats = logger.getStatistics();
  health.checks.performance = {
    averageExecutionTime: stats.averageExecutionTime,
    status: stats.averageExecutionTime < 100 ? 'ok' : 'warning'
  };
  
  res.status(health.status === 'ok' ? 200 : 503).json(health);
});
```

## Getting Help

### Diagnostic Information

When reporting issues, include:

1. **System Information**
   ```bash
   node --version
   npm --version
   echo $NODE_ENV
   ```

2. **Configuration**
   ```javascript
   console.log({
     validationTimeout: process.env.VALIDATION_TIMEOUT,
     expressionTimeout: process.env.EXPRESSION_TIMEOUT,
     logLevel: process.env.LOG_LEVEL
   });
   ```

3. **Error Details**
   - Full error message and stack trace
   - Request/response examples
   - Rule definitions involved
   - Instance data (sanitized)

4. **Performance Metrics**
   ```javascript
   const stats = logger.getStatistics();
   console.log('System stats:', stats);
   ```

### Support Channels

1. **Documentation**: Check API Reference and guides
2. **Logs**: Enable debug logging for detailed information
3. **Health Check**: Use `/health` endpoint for system status
4. **Testing**: Use validation test endpoints to isolate issues

### Self-Service Tools

1. **Rule Validator**
   ```bash
   curl -X POST /api/validation/rules/validate -d '{"rule": "definition"}'
   ```

2. **Expression Tester**
   ```bash
   curl -X POST /api/validation/validate -d '{"operation": "create", "instance": {}}'
   ```

3. **Performance Profiler**
   ```javascript
   const profiler = new ValidationProfiler();
   profiler.start();
   await validationEngine.validate(context);
   const report = profiler.stop();
   console.log('Performance report:', report);
   ```

Remember to check the system logs and enable debug mode when troubleshooting issues. Most problems can be resolved by carefully reviewing error messages and following the diagnostic steps outlined in this guide.
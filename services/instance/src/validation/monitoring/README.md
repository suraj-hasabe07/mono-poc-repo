# Validation Monitoring and Logging

This module provides comprehensive monitoring and logging capabilities for the validation system, enabling detailed tracking of validation executions, rule performance, and system health.

## Features

### 📊 Comprehensive Metrics Collection
- **Validation Execution Metrics**: Track timing, success rates, and rule execution counts
- **Rule Performance Tracking**: Monitor individual rule execution frequency and performance
- **Expression Evaluation Monitoring**: Log custom expression evaluation with error details
- **Operational Statistics**: Aggregate metrics for system health monitoring

### 🔍 Detailed Logging
- **Structured Logging**: JSON-formatted logs with consistent metadata
- **Configurable Log Levels**: DEBUG, INFO, WARN, ERROR with filtering
- **Execution Correlation**: Track related operations with unique execution IDs
- **Context-Rich Logs**: Include instance IDs, operation types, and property paths

### ⚡ Performance Monitoring
- **Execution Timing**: Measure validation and rule execution duration
- **Cache Hit Tracking**: Monitor result cache effectiveness
- **Parallel Execution Metrics**: Track concurrent rule execution performance
- **Memory Usage Tracking**: Monitor metrics storage with configurable limits

## Quick Start

### Basic Usage

```typescript
import { ValidationEngine, createLogger, LogLevel } from '@/validation';

// Create a custom logger
const logger = createLogger({
  logLevel: LogLevel.INFO,
  enableMetrics: true,
  maxExecutionMetrics: 10000
});

// Create validation engine with monitoring
const validationEngine = new ValidationEngine(
  ruleRepository,
  validatorRegistry,
  undefined, // default expression evaluator
  undefined, // default state transition validator
  {
    logger: logger // Enable monitoring
  }
);

// Validation operations are automatically logged
const result = await validationEngine.validate(context);

// Access collected statistics
const stats = logger.getStatistics();
console.log(`Success rate: ${stats.successfulExecutions / stats.totalExecutions * 100}%`);
```

### Advanced Configuration

```typescript
import { createLogger, LogLevel } from '@/validation/monitoring';

const logger = createLogger({
  // Logging configuration
  logLevel: LogLevel.DEBUG,
  enableConsoleOutput: true,
  
  // Metrics configuration
  enableMetrics: true,
  maxExecutionMetrics: 10000,
  maxRuleMetrics: 50000,
  maxExpressionMetrics: 50000,
  
  // Custom log output
  customLogger: (level, message, metadata) => {
    // Send to external logging service
    externalLogger.log({ level, message, ...metadata });
  }
});
```

## API Reference

### ValidationLogger

The main logging class that provides comprehensive monitoring capabilities.

#### Methods

##### `generateExecutionId(): string`
Generates a unique execution ID for tracking related operations.

##### `logValidationStart(executionId: string, context: ValidationContext): void`
Logs the start of a validation execution with context information.

##### `logValidationComplete(executionId: string, context: ValidationContext, result: ValidationResult, duration: number, executedRules: ValidationRule[]): void`
Logs the completion of a validation execution with comprehensive metrics.

##### `logRuleExecution(executionId: string, rule: ValidationRule, duration: number, success: boolean, errorMessage?: string, propertyPath?: string, operation?: string): void`
Logs the execution of an individual validation rule.

##### `logExpressionEvaluation(executionId: string, ruleId: string, expression: string, duration: number, success: boolean, errorMessage?: string, operation?: string): void`
Logs custom expression evaluation with timing and error details.

##### `getStatistics(): ValidationStatistics`
Returns comprehensive statistics about validation system performance.

##### `getRecentExecutions(limit?: number): ValidationExecutionMetrics[]`
Returns recent validation executions, most recent first.

##### `getRuleExecutionFrequency(): Map<string, number>`
Returns execution frequency for each rule.

##### `getRecentExpressionErrors(limit?: number): ExpressionEvaluationMetrics[]`
Returns recent expression evaluation errors.

### Configuration Types

#### LoggerConfig
```typescript
interface LoggerConfig {
  logLevel?: LogLevel;                    // Minimum log level (default: INFO)
  enableConsoleOutput?: boolean;          // Enable console logging (default: true)
  enableMetrics?: boolean;                // Enable metrics collection (default: true)
  maxExecutionMetrics?: number;           // Max execution metrics to store (default: 10000)
  maxRuleMetrics?: number;                // Max rule metrics to store (default: 50000)
  maxExpressionMetrics?: number;          // Max expression metrics to store (default: 50000)
  customLogger?: (level: LogLevel, message: string, metadata?: Record<string, unknown>) => void;
}
```

#### ValidationStatistics
```typescript
interface ValidationStatistics {
  totalExecutions: number;                // Total validation executions
  successfulExecutions: number;           // Successful validations
  failedExecutions: number;               // Failed validations
  averageExecutionTime: number;           // Average execution time in ms
  totalRulesExecuted: number;             // Total rules executed across all validations
  ruleExecutionFrequency: Map<string, number>; // Rule execution counts
  expressionEvaluationErrors: number;     // Expression evaluation failures
  lastUpdated: Date;                      // Last statistics update
}
```

## Log Output Examples

### Validation Start
```
[2024-01-15T10:30:00.000Z] [INFO] Starting validation execution exec_1705315800000_abc123def {
  "executionId": "exec_1705315800000_abc123def",
  "operation": "create",
  "instanceId": "user-456",
  "modifiedProperties": null,
  "currentState": null,
  "targetState": null
}
```

### Validation Completion
```
[2024-01-15T10:30:00.150Z] [INFO] Validation execution exec_1705315800000_abc123def completed in 150ms - SUCCESS {
  "executionId": "exec_1705315800000_abc123def",
  "operation": "create",
  "duration": 150,
  "rulesExecuted": 3,
  "rulesSucceeded": 3,
  "rulesFailed": 0,
  "success": true,
  "errorCount": 0,
  "warningCount": 0,
  "instanceId": "user-456"
}
```

### Rule Execution
```
[2024-01-15T10:30:00.125Z] [DEBUG] Rule Email Validation (rule-email-001) executed in 25ms - PASSED {
  "executionId": "exec_1705315800000_abc123def",
  "ruleId": "rule-email-001",
  "ruleName": "Email Validation",
  "duration": 25,
  "success": true,
  "propertyPath": "email",
  "operation": "create",
  "severity": "error",
  "priority": 2
}
```

### Expression Evaluation Error
```
[2024-01-15T10:30:00.135Z] [ERROR] Expression evaluation for rule rule-age-001 completed in 10ms - FAILED {
  "executionId": "exec_1705315800000_abc123def",
  "ruleId": "rule-age-001",
  "expression": "instance.age >= minimumAge",
  "duration": 10,
  "success": false,
  "errorMessage": "ReferenceError: minimumAge is not defined",
  "operation": "create"
}
```

## Integration with External Systems

### Sending Logs to External Services

```typescript
const logger = createLogger({
  customLogger: (level, message, metadata) => {
    // Send to Elasticsearch
    elasticsearchClient.index({
      index: 'validation-logs',
      body: {
        timestamp: new Date(),
        level,
        message,
        ...metadata
      }
    });
    
    // Send to DataDog
    datadogLogger.log(message, metadata, { level });
    
    // Send to CloudWatch
    cloudWatchLogs.putLogEvents({
      logGroupName: 'validation-system',
      logStreamName: 'validation-executions',
      logEvents: [{
        timestamp: Date.now(),
        message: JSON.stringify({ level, message, ...metadata })
      }]
    });
  }
});
```

### Metrics Export for Monitoring

```typescript
// Export metrics to Prometheus
function exportPrometheusMetrics(logger: ValidationLogger) {
  const stats = logger.getStatistics();
  
  return `
# HELP validation_executions_total Total number of validation executions
# TYPE validation_executions_total counter
validation_executions_total ${stats.totalExecutions}

# HELP validation_success_rate Success rate of validations
# TYPE validation_success_rate gauge
validation_success_rate ${stats.successfulExecutions / stats.totalExecutions}

# HELP validation_avg_duration_ms Average validation duration in milliseconds
# TYPE validation_avg_duration_ms gauge
validation_avg_duration_ms ${stats.averageExecutionTime}

# HELP validation_expression_errors_total Total expression evaluation errors
# TYPE validation_expression_errors_total counter
validation_expression_errors_total ${stats.expressionEvaluationErrors}
  `.trim();
}
```

## Performance Considerations

### Memory Management
- Metrics are stored in memory with configurable limits
- Automatic cleanup of old metrics when limits are reached
- LRU eviction for optimal memory usage

### Performance Impact
- Logging adds minimal overhead (~1-5ms per validation)
- Metrics collection is optional and can be disabled
- Asynchronous logging prevents blocking validation execution

### Recommended Configuration
```typescript
// Production configuration
const productionLogger = createLogger({
  logLevel: LogLevel.WARN,           // Reduce log volume
  enableMetrics: true,               // Keep metrics for monitoring
  maxExecutionMetrics: 5000,         // Limit memory usage
  maxRuleMetrics: 25000,
  maxExpressionMetrics: 25000,
  customLogger: sendToExternalService // Use external logging
});

// Development configuration
const developmentLogger = createLogger({
  logLevel: LogLevel.DEBUG,          // Verbose logging
  enableConsoleOutput: true,         // Console output for debugging
  enableMetrics: true,
  maxExecutionMetrics: 1000,         // Smaller limits for dev
  maxRuleMetrics: 5000,
  maxExpressionMetrics: 5000
});
```

## Troubleshooting

### Common Issues

1. **High Memory Usage**: Reduce `maxExecutionMetrics`, `maxRuleMetrics`, and `maxExpressionMetrics`
2. **Performance Impact**: Set `logLevel` to `WARN` or `ERROR` in production
3. **Missing Logs**: Check `logLevel` configuration and custom logger implementation
4. **Incomplete Metrics**: Ensure `enableMetrics` is `true` and logger is passed to ValidationEngine

### Debug Mode

Enable debug logging to see detailed execution information:

```typescript
logger.setLogLevel(LogLevel.DEBUG);

// Or create with debug level
const debugLogger = createLogger({
  logLevel: LogLevel.DEBUG,
  enableConsoleOutput: true
});
```

## Examples

See the complete examples in:
- `src/validation/examples/monitoring-example.ts` - Comprehensive monitoring demonstration
- `src/validation/engine/ValidationEngine.monitoring.test.ts` - Integration tests
/**
 * Monitoring and Logging Example
 * Demonstrates how to use the validation system with comprehensive monitoring
 */

import { 
  ValidationEngine, 
  ValidationLogger, 
  LogLevel, 
  createLogger,
  ValidationContext,
  ValidationRule 
} from '../index';
import { InMemoryRuleRepository } from '../rules/RuleRepository';
import { ValidatorRegistry } from '../validators/ValidatorRegistry';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';

async function demonstrateMonitoring() {
  console.log('🔍 Validation Monitoring and Logging Example\n');

  // Create a custom logger with detailed configuration
  const logger = createLogger({
    logLevel: LogLevel.DEBUG,
    enableConsoleOutput: true,
    enableMetrics: true,
    maxExecutionMetrics: 1000,
    maxRuleMetrics: 5000,
    maxExpressionMetrics: 5000
  });

  // Create validation components with the custom logger
  const ruleRepository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  
  const validationEngine = new ValidationEngine(
    ruleRepository,
    validatorRegistry,
    undefined, // Use default expression evaluator
    undefined, // Use default state transition validator
    {
      enableResultCache: true,
      enableParallelExecution: true,
      maxConcurrency: 5,
      logger: logger // Pass our custom logger
    }
  );

  // Create some validation rules for demonstration
  const rules: ValidationRule[] = [
    {
      id: 'rule-1',
      name: 'Name Required',
      description: 'User name is required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['name'],
      validator: {
        type: 'built-in',
        name: 'required'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'rule-2',
      name: 'Email Format',
      description: 'Email must be valid format',
      enabled: true,
      priority: 2,
      severity: 'error',
      targetProperties: ['email'],
      validator: {
        type: 'custom',
        expression: 'utils.isEmail(instance.email)'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    },
    {
      id: 'rule-3',
      name: 'Age Range',
      description: 'Age must be between 18 and 120',
      enabled: true,
      priority: 3,
      severity: 'warning',
      targetProperties: ['age'],
      validator: {
        type: 'custom',
        expression: 'utils.inRange(instance.age, 18, 120)'
      },
      createdAt: new Date(),
      updatedAt: new Date()
    }
  ];

  // Add rules to repository
  for (const rule of rules) {
    await ruleRepository.create(rule);
  }

  console.log('📋 Created validation rules with monitoring enabled\n');

  // Test Case 1: Valid instance
  console.log('🧪 Test 1: Validating valid instance');
  const validContext: ValidationContext = {
    operation: 'create',
    instance: {
      id: 'user-123',
      name: 'John Doe',
      email: 'john.doe@example.com',
      age: 30
    }
  };

  const validResult = await validationEngine.validate(validContext);
  console.log(`✅ Validation result: ${validResult.valid ? 'PASSED' : 'FAILED'}`);
  console.log(`   Executed rules: ${validResult.executedRules.length}`);
  console.log(`   Errors: ${validResult.errors.length}, Warnings: ${validResult.warnings.length}\n`);

  // Test Case 2: Invalid instance
  console.log('🧪 Test 2: Validating invalid instance');
  const invalidContext: ValidationContext = {
    operation: 'create',
    instance: {
      id: 'user-456',
      name: '', // Invalid: empty name
      email: 'invalid-email', // Invalid: bad email format
      age: 15 // Warning: under 18
    }
  };

  const invalidResult = await validationEngine.validate(invalidContext);
  console.log(`❌ Validation result: ${invalidResult.valid ? 'PASSED' : 'FAILED'}`);
  console.log(`   Executed rules: ${invalidResult.executedRules.length}`);
  console.log(`   Errors: ${invalidResult.errors.length}, Warnings: ${invalidResult.warnings.length}`);
  
  if (invalidResult.errors.length > 0) {
    console.log('   Error details:');
    invalidResult.errors.forEach(error => {
      console.log(`     - ${error.propertyPath}: ${error.message}`);
    });
  }
  
  if (invalidResult.warnings.length > 0) {
    console.log('   Warning details:');
    invalidResult.warnings.forEach(warning => {
      console.log(`     - ${warning.propertyPath}: ${warning.message}`);
    });
  }
  console.log();

  // Test Case 3: Update operation with modified properties
  console.log('🧪 Test 3: Validating update operation');
  const updateContext: ValidationContext = {
    operation: 'update',
    instance: {
      id: 'user-123',
      name: 'John Smith', // Changed name
      email: 'john.doe@example.com',
      age: 30
    },
    originalInstance: {
      id: 'user-123',
      name: 'John Doe',
      email: 'john.doe@example.com',
      age: 30
    },
    modifiedProperties: ['name'] // Only name was modified
  };

  const updateResult = await validationEngine.validate(updateContext);
  console.log(`✅ Update validation result: ${updateResult.valid ? 'PASSED' : 'FAILED'}`);
  console.log(`   Executed rules: ${updateResult.executedRules.length} (incremental validation)\n`);

  // Display comprehensive statistics
  console.log('📊 Validation Statistics:');
  const stats = logger.getStatistics();
  console.log(`   Total executions: ${stats.totalExecutions}`);
  console.log(`   Successful executions: ${stats.successfulExecutions}`);
  console.log(`   Failed executions: ${stats.failedExecutions}`);
  console.log(`   Average execution time: ${stats.averageExecutionTime.toFixed(2)}ms`);
  console.log(`   Total rules executed: ${stats.totalRulesExecuted}`);
  console.log(`   Expression evaluation errors: ${stats.expressionEvaluationErrors}`);
  
  console.log('\n📈 Rule Execution Frequency:');
  stats.ruleExecutionFrequency.forEach((count, ruleId) => {
    const rule = rules.find(r => r.id === ruleId);
    console.log(`   ${rule?.name || ruleId}: ${count} times`);
  });

  // Display recent executions
  console.log('\n🕒 Recent Executions:');
  const recentExecutions = logger.getRecentExecutions(5);
  recentExecutions.forEach(execution => {
    console.log(`   ${execution.executionId}: ${execution.operation} - ${execution.success ? 'SUCCESS' : 'FAILED'} (${execution.duration}ms)`);
  });

  // Display recent expression errors (if any)
  const recentErrors = logger.getRecentExpressionErrors(5);
  if (recentErrors.length > 0) {
    console.log('\n❌ Recent Expression Errors:');
    recentErrors.forEach(error => {
      console.log(`   Rule ${error.ruleId}: ${error.errorMessage} (${error.duration}ms)`);
    });
  }

  console.log('\n🎉 Monitoring demonstration completed!');
  console.log('The validation system now provides comprehensive logging and metrics for:');
  console.log('  • Validation execution timing and success rates');
  console.log('  • Individual rule execution frequency and performance');
  console.log('  • Expression evaluation errors with detailed context');
  console.log('  • Operational metrics for monitoring and debugging');
}

// Run the demonstration
if (require.main === module) {
  demonstrateMonitoring().catch(console.error);
}

export { demonstrateMonitoring };
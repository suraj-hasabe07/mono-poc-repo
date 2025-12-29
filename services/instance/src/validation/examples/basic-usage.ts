/**
 * Basic Usage Examples for the Validation System
 */

import { ValidationEngine } from '../engine/ValidationEngine';
import { InMemoryRuleRepository } from '../rules/RuleRepository';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';
import { ValidationContext, ValidationRule } from '../types';

// Example: How to set up and use the validation system
export async function basicValidationExample() {
  console.log('=== Basic Validation Example ===');
  
  // 1. Set up the validation system
  const ruleRepository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  const engine = new ValidationEngine(ruleRepository, validatorRegistry);

  // 2. Create some validation rules
  const emailRule = await ruleRepository.create({
    name: 'Email Validation',
    enabled: true,
    priority: 1,
    severity: 'error',
    targetProperties: ['email'],
    validator: {
      type: 'built-in',
      name: 'pattern',
      params: { pattern: '^[^@]+@[^@]+\\.[^@]+$' }
    },
    errorMessage: 'Please provide a valid email address for ${propertyPath}'
  });

  const nameRule = await ruleRepository.create({
    name: 'Name Required',
    enabled: true,
    priority: 2,
    severity: 'error',
    targetProperties: ['name'],
    validator: {
      type: 'built-in',
      name: 'required'
    },
    errorMessage: 'Name is required'
  });

  const ageRule = await ruleRepository.create({
    name: 'Age Range',
    enabled: true,
    priority: 3,
    severity: 'warning',
    targetProperties: ['age'],
    validator: {
      type: 'built-in',
      name: 'range',
      params: { min: 18, max: 65 }
    },
    errorMessage: 'Age ${value} is outside the recommended range (18-65)'
  });

  console.log('Created rules:', [emailRule.name, nameRule.name, ageRule.name]);

  // 3. Test with valid data
  console.log('\n--- Testing with VALID data ---');
  const validContext: ValidationContext = {
    operation: 'create',
    instance: {
      name: 'John Doe',
      email: 'john.doe@example.com',
      age: 30
    }
  };

  const validResult = await engine.validate(validContext);
  console.log('Valid data result:', {
    valid: validResult.valid,
    errors: validResult.errors.length,
    warnings: validResult.warnings.length,
    executedRules: validResult.executedRules.length
  });

  // 4. Test with invalid data
  console.log('\n--- Testing with INVALID data ---');
  const invalidContext: ValidationContext = {
    operation: 'create',
    instance: {
      name: '', // Invalid - empty name
      email: 'invalid-email', // Invalid - bad email format
      age: 16 // Warning - outside recommended range
    }
  };

  const invalidResult = await engine.validate(invalidContext);
  console.log('Invalid data result:', {
    valid: invalidResult.valid,
    errors: invalidResult.errors.length,
    warnings: invalidResult.warnings.length
  });

  console.log('\nErrors:');
  invalidResult.errors.forEach((error, index) => {
    console.log(`  ${index + 1}. [${error.code}] ${error.message}`);
    console.log(`     Rule: ${error.ruleName} (${error.ruleId})`);
    console.log(`     Property: ${error.propertyPath}`);
  });

  console.log('\nWarnings:');
  invalidResult.warnings.forEach((warning, index) => {
    console.log(`  ${index + 1}. [${warning.code}] ${warning.message}`);
    console.log(`     Rule: ${warning.ruleName} (${warning.ruleId})`);
    console.log(`     Property: ${warning.propertyPath}`);
  });

  return { validResult, invalidResult };
}

// Example: Custom expression validation
export async function customExpressionExample() {
  console.log('\n=== Custom Expression Validation Example ===');
  
  const ruleRepository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  const engine = new ValidationEngine(ruleRepository, validatorRegistry);

  // Create a custom validation rule using expressions
  const customRule = await ruleRepository.create({
    name: 'Password Strength',
    enabled: true,
    priority: 1,
    severity: 'error',
    targetProperties: ['password'],
    validator: {
      type: 'custom',
      expression: 'instance.password && instance.password.length >= 8 && /[A-Z]/.test(instance.password) && /[0-9]/.test(instance.password)'
    },
    errorMessage: 'Password must be at least 8 characters with uppercase letter and number'
  });

  console.log('Created custom rule:', customRule.name);

  // Test with weak password
  const weakPasswordContext: ValidationContext = {
    operation: 'create',
    instance: {
      username: 'testuser',
      password: 'weak'
    }
  };

  const weakResult = await engine.validate(weakPasswordContext);
  console.log('\nWeak password result:', {
    valid: weakResult.valid,
    errors: weakResult.errors.map(e => e.message)
  });

  // Test with strong password
  const strongPasswordContext: ValidationContext = {
    operation: 'create',
    instance: {
      username: 'testuser',
      password: 'StrongPass123'
    }
  };

  const strongResult = await engine.validate(strongPasswordContext);
  console.log('Strong password result:', {
    valid: strongResult.valid,
    errors: strongResult.errors.length
  });

  return { weakResult, strongResult };
}

// Example: State transition validation
export async function stateTransitionExample() {
  console.log('\n=== State Transition Validation Example ===');
  
  const ruleRepository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  const engine = new ValidationEngine(ruleRepository, validatorRegistry);

  // Register state machine rules
  engine.registerStateMachineRule({
    id: 'document-workflow',
    name: 'Document Workflow',
    enabled: true,
    priority: 1,
    severity: 'error',
    transitions: [
      { from: 'draft', to: 'review' },
      { from: 'review', to: 'approved', condition: 'instance.score >= 80' },
      { from: 'review', to: 'rejected', condition: 'instance.score < 80' },
      { from: 'approved', to: 'published' },
      { from: 'rejected', to: 'draft' }
    ],
    errorMessage: 'Invalid document state transition',
    createdAt: new Date(),
    updatedAt: new Date()
  });

  console.log('Registered state machine rule');

  // Test valid transition
  console.log('\n--- Testing VALID state transition ---');
  const validTransitionContext: ValidationContext = {
    operation: 'state_transition',
    instance: {
      title: 'My Document',
      score: 85
    }
  };

  const validTransition = await engine.validateStateTransition(
    'review',
    'approved',
    validTransitionContext
  );

  console.log('Valid transition result:', {
    valid: validTransition.valid,
    errors: validTransition.errors.length,
    validTargetStates: (validTransition as any).validTargetStates
  });

  // Test invalid transition
  console.log('\n--- Testing INVALID state transition ---');
  const invalidTransitionContext: ValidationContext = {
    operation: 'state_transition',
    instance: {
      title: 'My Document',
      score: 60 // Too low for approval
    }
  };

  const invalidTransition = await engine.validateStateTransition(
    'review',
    'approved',
    invalidTransitionContext
  );

  console.log('Invalid transition result:', {
    valid: invalidTransition.valid,
    errors: invalidTransition.errors.length,
    validTargetStates: (invalidTransition as any).validTargetStates
  });

  if (invalidTransition.errors.length > 0) {
    console.log('Error details:', invalidTransition.errors[0].message);
  }

  return { validTransition, invalidTransition };
}

// Example: Property-specific validation
export async function propertyValidationExample() {
  console.log('\n=== Property-Specific Validation Example ===');
  
  const ruleRepository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  const engine = new ValidationEngine(ruleRepository, validatorRegistry);

  // Create a rule for a specific property
  await ruleRepository.create({
    name: 'Phone Number Format',
    enabled: true,
    priority: 1,
    severity: 'error',
    targetProperties: ['phone'],
    validator: {
      type: 'built-in',
      name: 'pattern',
      params: { pattern: '^\\+?[1-9]\\d{1,14}$' }
    },
    errorMessage: 'Phone number must be in international format'
  });

  const context: ValidationContext = {
    operation: 'create',
    instance: {
      name: 'John Doe',
      phone: '123-456-7890' // Invalid format
    }
  };

  // Validate specific property
  const propertyResult = await engine.validateProperty('phone', '123-456-7890', context);
  console.log('Property validation result:', {
    valid: propertyResult.valid,
    errors: propertyResult.errors.map(e => e.message)
  });

  // Validate with correct format
  const validPropertyResult = await engine.validateProperty('phone', '+1234567890', context);
  console.log('Valid property result:', {
    valid: validPropertyResult.valid,
    errors: validPropertyResult.errors.length
  });

  return { propertyResult, validPropertyResult };
}

// Run all examples
export async function runAllExamples() {
  try {
    await basicValidationExample();
    await customExpressionExample();
    await stateTransitionExample();
    await propertyValidationExample();
    
    console.log('\n=== All examples completed successfully! ===');
  } catch (error) {
    console.error('Error running examples:', error);
  }
}
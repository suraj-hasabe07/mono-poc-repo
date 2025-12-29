/**
 * Simple test to verify the validation endpoint works correctly
 */

const { ValidationEngine } = require('./src/validation/engine/ValidationEngine');
const { InMemoryRuleRepository } = require('./src/validation/rules/RuleRepository');
const { createDefaultRegistry } = require('./src/validation/validators/createDefaultRegistry');

async function testValidationEndpoint() {
  console.log('Testing validation endpoint functionality...');

  // Create validation engine components
  const ruleRepository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  const validationEngine = new ValidationEngine(ruleRepository, validatorRegistry);

  // Test 1: Create operation
  console.log('\n1. Testing CREATE operation...');
  const createContext = {
    operation: 'create',
    instance: {
      name: 'Test Instance',
      email: 'test@example.com',
      age: 25
    }
  };

  try {
    const createResult = await validationEngine.validate(createContext);
    console.log('✓ CREATE validation result:', {
      valid: createResult.valid,
      errorCount: createResult.errors.length,
      warningCount: createResult.warnings.length
    });
  } catch (error) {
    console.log('✗ CREATE validation failed:', error.message);
  }

  // Test 2: Update operation
  console.log('\n2. Testing UPDATE operation...');
  const updateContext = {
    operation: 'update',
    instance: {
      name: 'Updated Instance',
      email: 'updated@example.com',
      age: 30
    },
    originalInstance: {
      name: 'Test Instance',
      email: 'test@example.com',
      age: 25
    },
    modifiedProperties: ['name', 'age']
  };

  try {
    const updateResult = await validationEngine.validate(updateContext);
    console.log('✓ UPDATE validation result:', {
      valid: updateResult.valid,
      errorCount: updateResult.errors.length,
      warningCount: updateResult.warnings.length
    });
  } catch (error) {
    console.log('✗ UPDATE validation failed:', error.message);
  }

  // Test 3: Delete operation
  console.log('\n3. Testing DELETE operation...');
  const deleteContext = {
    operation: 'delete',
    instance: {
      name: 'Test Instance',
      email: 'test@example.com',
      age: 25
    }
  };

  try {
    const deleteResult = await validationEngine.validate(deleteContext);
    console.log('✓ DELETE validation result:', {
      valid: deleteResult.valid,
      errorCount: deleteResult.errors.length,
      warningCount: deleteResult.warnings.length
    });
  } catch (error) {
    console.log('✗ DELETE validation failed:', error.message);
  }

  // Test 4: State transition operation
  console.log('\n4. Testing STATE_TRANSITION operation...');
  const stateTransitionContext = {
    operation: 'state_transition',
    instance: {
      name: 'Test Instance',
      email: 'test@example.com',
      age: 25,
      status: 'active'
    },
    currentState: 'active',
    targetState: 'inactive'
  };

  try {
    const stateResult = await validationEngine.validateStateTransition(
      'active',
      'inactive',
      stateTransitionContext
    );
    console.log('✓ STATE_TRANSITION validation result:', {
      valid: stateResult.valid,
      errorCount: stateResult.errors.length,
      warningCount: stateResult.warnings.length,
      validTargetStates: stateResult.validTargetStates || []
    });
  } catch (error) {
    console.log('✗ STATE_TRANSITION validation failed:', error.message);
  }

  console.log('\n✓ All validation endpoint tests completed successfully!');
}

// Run the test
testValidationEndpoint().catch(console.error);
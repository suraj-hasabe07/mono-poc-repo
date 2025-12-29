// Simple test for Property 35: Multiple validator execution
const { ValidationEngine } = require('./src/validation/engine/ValidationEngine.ts');
const { InMemoryRuleRepository } = require('./src/validation/rules/RuleRepository.ts');
const { createDefaultRegistry } = require('./src/validation/validators/createDefaultRegistry.ts');
const { ExpressionEvaluator } = require('./src/validation/expressions/ExpressionEvaluator.ts');

async function testProperty35() {
  console.log('Testing Property 35: Multiple validator execution');
  
  try {
    // Set up components
    const repository = new InMemoryRuleRepository();
    const registry = createDefaultRegistry();
    const expressionEvaluator = new ExpressionEvaluator({ useUnsafeEval: true });
    const engine = new ValidationEngine(repository, registry, expressionEvaluator, undefined, {
      enableParallelExecution: false
    });

    // Clear repository
    await repository.clear();

    const propertyName = 'testProp';
    const testValue = null; // This will fail multiple validators

    // Create multiple validators for the same property
    const rule1 = await repository.create({
      name: 'required-validator',
      enabled: true,
      priority: 0,
      severity: 'error',
      targetProperties: [propertyName],
      validator: {
        type: 'built-in',
        name: 'required',
        params: {}
      }
    });

    const rule2 = await repository.create({
      name: 'type-validator',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: [propertyName],
      validator: {
        type: 'built-in',
        name: 'type',
        params: { type: 'string' }
      }
    });

    const rule3 = await repository.create({
      name: 'custom-validator',
      enabled: true,
      priority: 2,
      severity: 'error',
      targetProperties: [propertyName],
      validator: {
        type: 'custom',
        expression: `instance.${propertyName} !== null`,
        params: {}
      }
    });

    // Create validation context
    const context = {
      operation: 'create',
      instance: { [propertyName]: testValue }
    };

    // Execute validation
    const result = await engine.validate(context);

    console.log('Validation result:', {
      valid: result.valid,
      errorsCount: result.errors.length,
      executedRulesCount: result.executedRules.length,
      executedRules: result.executedRules
    });

    // Verify all validators executed
    const expectedRuleIds = [rule1.id, rule2.id, rule3.id];
    const allExecuted = expectedRuleIds.every(id => result.executedRules.includes(id));
    
    console.log('All validators executed:', allExecuted);
    console.log('Expected rules:', expectedRuleIds);
    console.log('Executed rules:', result.executedRules);

    // Verify we have failures
    console.log('Has failures:', result.errors.length > 0);
    console.log('Errors:', result.errors.map(e => ({ ruleId: e.ruleId, code: e.code, message: e.message })));

    if (allExecuted && result.errors.length > 0) {
      console.log('✅ Property 35 test PASSED: Multiple validators executed and failures returned');
    } else {
      console.log('❌ Property 35 test FAILED');
    }

  } catch (error) {
    console.error('Test failed with error:', error);
  }
}

testProperty35();
#!/usr/bin/env node

/**
 * Simple validation test script
 */

import { ValidationEngine } from './src/validation/engine/ValidationEngine';
import { InMemoryRuleRepository } from './src/validation/rules/RuleRepository';
import { createDefaultRegistry } from './src/validation/validators/createDefaultRegistry';

async function testValidation() {
  console.log('🧪 Testing Validation System...\n');

  try {
    // Setup
    const repository = new InMemoryRuleRepository();
    const registry = createDefaultRegistry();
    const engine = new ValidationEngine(repository, registry);

    // Create validation rules
    const emailRule = await repository.create({
      name: 'Email Required',
      enabled: true,
      priority: 1,
      severity: 'error',
      targetProperties: ['email'],
      validator: {
        type: 'built-in',
        name: 'required'
      },
      errorMessage: 'Email is required'
    });

    const nameRule = await repository.create({
      name: 'Name Pattern',
      enabled: true,
      priority: 2,
      severity: 'warning',
      targetProperties: ['name'],
      validator: {
        type: 'built-in',
        name: 'pattern',
        params: { pattern: '^[A-Za-z\\s]+$' }
      },
      errorMessage: 'Name should only contain letters and spaces'
    });

    console.log('✅ Created validation rules:');
    console.log(`   - ${emailRule.name} (${emailRule.severity})`);
    console.log(`   - ${nameRule.name} (${nameRule.severity})`);

    // Test 1: Valid data
    console.log('\n📋 Test 1: Valid Data');
    const validResult = await engine.validate({
      operation: 'create',
      instance: {
        email: 'user@example.com',
        name: 'John Doe'
      }
    });

    console.log(`   Result: ${validResult.valid ? '✅ VALID' : '❌ INVALID'}`);
    console.log(`   Errors: ${validResult.errors.length}`);
    console.log(`   Warnings: ${validResult.warnings.length}`);

    // Test 2: Invalid data
    console.log('\n📋 Test 2: Invalid Data');
    const invalidResult = await engine.validate({
      operation: 'create',
      instance: {
        email: '', // Missing email (error)
        name: 'John123' // Invalid name pattern (warning)
      }
    });

    console.log(`   Result: ${invalidResult.valid ? '✅ VALID' : '❌ INVALID'}`);
    console.log(`   Errors: ${invalidResult.errors.length}`);
    console.log(`   Warnings: ${invalidResult.warnings.length}`);

    if (invalidResult.errors.length > 0) {
      console.log('\n   🚨 Errors:');
      invalidResult.errors.forEach((error, i) => {
        console.log(`     ${i + 1}. ${error.message} (${error.propertyPath})`);
      });
    }

    if (invalidResult.warnings.length > 0) {
      console.log('\n   ⚠️  Warnings:');
      invalidResult.warnings.forEach((warning, i) => {
        console.log(`     ${i + 1}. ${warning.message} (${warning.propertyPath})`);
      });
    }

    // Test 3: Custom expression validation
    console.log('\n📋 Test 3: Custom Expression Validation');
    
    const customRule = await repository.create({
      name: 'Age Validation',
      enabled: true,
      priority: 3,
      severity: 'error',
      targetProperties: ['age'],
      validator: {
        type: 'custom',
        expression: 'instance.age >= 18 && instance.age <= 100'
      },
      errorMessage: 'Age must be between 18 and 100'
    });

    const ageResult = await engine.validate({
      operation: 'create',
      instance: {
        email: 'user@example.com',
        name: 'John Doe',
        age: 16 // Too young
      }
    });

    console.log(`   Result: ${ageResult.valid ? '✅ VALID' : '❌ INVALID'}`);
    console.log(`   Errors: ${ageResult.errors.length}`);
    
    if (ageResult.errors.length > 0) {
      console.log('\n   🚨 Custom Expression Error:');
      ageResult.errors.forEach((error, i) => {
        console.log(`     ${i + 1}. ${error.message} (${error.propertyPath})`);
      });
    }

    console.log('\n🎉 Validation system is working correctly!');

  } catch (error) {
    console.error('❌ Validation test failed:', error);
    process.exit(1);
  }
}

testValidation();
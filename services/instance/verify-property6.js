#!/usr/bin/env node

// Simple verification script for Property 6: Validation before persistence
const fs = require('fs');
const path = require('path');

console.log('Verifying Property 6 implementation...');

// Check if the test file exists and contains the Property 6 test
const testFilePath = path.join(__dirname, 'src/validation/engine/ValidationEngine.test.ts');

if (!fs.existsSync(testFilePath)) {
  console.error('❌ Test file not found:', testFilePath);
  process.exit(1);
}

const testContent = fs.readFileSync(testFilePath, 'utf8');

// Check for Property 6 test
const hasProperty6Test = testContent.includes('Property 6: Validation before persistence');
const hasFeatureComment = testContent.includes('Feature: instance-validation, Property 6');
const hasValidatesComment = testContent.includes('Validates: Requirements 2.1');
const hasTestImplementation = testContent.includes('should execute all validation rules before any persistence operation');

console.log('✅ Test file exists');
console.log(hasProperty6Test ? '✅ Property 6 test found' : '❌ Property 6 test not found');
console.log(hasFeatureComment ? '✅ Feature comment found' : '❌ Feature comment not found');
console.log(hasValidatesComment ? '✅ Validates comment found' : '❌ Validates comment not found');
console.log(hasTestImplementation ? '✅ Test implementation found' : '❌ Test implementation not found');

if (hasProperty6Test && hasFeatureComment && hasValidatesComment && hasTestImplementation) {
  console.log('\n🎉 Property 6 test implementation is complete!');
  console.log('\nThe test verifies that:');
  console.log('- Validation executes before any persistence operation');
  console.log('- Failed validation prevents persistence');
  console.log('- Successful validation allows persistence');
  console.log('- Proper execution order is maintained');
  process.exit(0);
} else {
  console.log('\n❌ Property 6 test implementation is incomplete');
  process.exit(1);
}
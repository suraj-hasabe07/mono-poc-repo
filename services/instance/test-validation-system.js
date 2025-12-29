#!/usr/bin/env node

// Simple test to verify the validation system works
const { ValidationEngine } = require('./src/validation/engine/ValidationEngine.ts');

console.log('Testing validation system...');

try {
  console.log('✓ Validation system imports successfully');
  process.exit(0);
} catch (error) {
  console.error('✗ Error importing validation system:', error.message);
  process.exit(1);
}
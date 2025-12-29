#!/usr/bin/env node

// Simple test runner to check if our Property 6 test works
const { spawn } = require('child_process');

console.log('Running Property 6 test...');

const vitest = spawn('npx', ['vitest', 'run', '--reporter=basic', 'src/validation/engine/ValidationEngine.test.ts'], {
  stdio: 'inherit',
  cwd: process.cwd()
});

vitest.on('close', (code) => {
  console.log(`Test process exited with code ${code}`);
  process.exit(code);
});

vitest.on('error', (err) => {
  console.error('Failed to start test process:', err);
  process.exit(1);
});
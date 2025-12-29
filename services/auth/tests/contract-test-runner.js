/**
 * Contract Test Runner for User CRUD API
 * Provides utilities for running specific contract test scenarios
 * Requirements: 4.4, 4.5, 4.6, 8.1-8.13
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Test scenario definitions
 */
const TEST_SCENARIOS = {
  // Positive scenarios
  'P-1': 'POST /users (ADMIN) → 201',
  'P-2': 'GET /users/{id} (ADMIN) → 200', 
  'P-3': 'GET /users (ADMIN) → 200',
  'P-4': 'PUT /users/{id} (ADMIN) → 200',
  'P-5': 'DELETE /users/{id} (ADMIN) → 204',
  
  // Negative validation scenarios
  'N-1': 'POST missing username → 400',
  'N-2': 'POST invalid role → 400',
  'N-3': 'PUT attempt to modify ID → 400',
  
  // Security and access control scenarios
  'S-1': 'GET /users (MANAGER) → 403',
  'S-2': 'POST /users (EMPLOYEE) → 403',
  'S-3': 'PUT /users/{id} non-existent → 404',
  'S-4': 'GET /users without token → 401',
  'S-5': 'PUT /users/{id} (MANAGER) → 403'
};

/**
 * Run all contract tests
 */
async function runAllTests() {
  console.log('🚀 Running all contract test scenarios...\n');
  
  try {
    const result = await runDredd();
    
    if (result.success) {
      console.log('✅ All contract tests passed!');
      console.log(`📊 Report generated: ${result.reportPath}`);
    } else {
      console.log('❌ Some contract tests failed');
      console.log(`📊 Report generated: ${result.reportPath}`);
      console.log(`Error: ${result.error}`);
    }
    
    return result;
  } catch (error) {
    console.error('💥 Failed to run contract tests:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Run specific test scenarios
 */
async function runSpecificTests(scenarios) {
  console.log(`🎯 Running specific test scenarios: ${scenarios.join(', ')}\n`);
  
  const scenarioNames = scenarios.map(s => TEST_SCENARIOS[s]).filter(Boolean);
  
  if (scenarioNames.length === 0) {
    throw new Error('No valid test scenarios provided');
  }
  
  try {
    const result = await runDredd(['--names', ...scenarioNames]);
    
    if (result.success) {
      console.log(`✅ Selected contract tests passed! (${scenarios.join(', ')})`);
    } else {
      console.log(`❌ Some selected contract tests failed (${scenarios.join(', ')})`);
    }
    
    return result;
  } catch (error) {
    console.error('💥 Failed to run specific contract tests:', error.message);
    return { success: false, error: error.message };
  }
}

/**
 * Run positive test scenarios (P-1 through P-5)
 */
async function runPositiveTests() {
  const positiveScenarios = ['P-1', 'P-2', 'P-3', 'P-4', 'P-5'];
  console.log('🟢 Running positive test scenarios...\n');
  return await runSpecificTests(positiveScenarios);
}

/**
 * Run negative validation scenarios (N-1 through N-3)
 */
async function runNegativeTests() {
  const negativeScenarios = ['N-1', 'N-2', 'N-3'];
  console.log('🟡 Running negative validation scenarios...\n');
  return await runSpecificTests(negativeScenarios);
}

/**
 * Run security and access control scenarios (S-1 through S-5)
 */
async function runSecurityTests() {
  const securityScenarios = ['S-1', 'S-2', 'S-3', 'S-4', 'S-5'];
  console.log('🔒 Running security and access control scenarios...\n');
  return await runSpecificTests(securityScenarios);
}

/**
 * Execute Dredd with specified options
 */
function runDredd(additionalArgs = []) {
  return new Promise((resolve, reject) => {
    const reportPath = path.join(__dirname, '..', 'test-results', 'dredd-report.html');
    
    // Ensure test-results directory exists
    const testResultsDir = path.dirname(reportPath);
    if (!fs.existsSync(testResultsDir)) {
      fs.mkdirSync(testResultsDir, { recursive: true });
    }
    
    const args = [
      'auth-spec.yaml',
      'http://localhost:3000',
      '--hookfiles=tests/dredd-hooks.js',
      '--reporter=html',
      `--output=${reportPath}`,
      '--color',
      '--level=info',
      ...additionalArgs
    ];
    
    console.log(`Running: dredd ${args.join(' ')}`);
    
    const dredd = spawn('npx', ['dredd', ...args], {
      stdio: 'pipe',
      cwd: path.join(__dirname, '..')
    });
    
    let stdout = '';
    let stderr = '';
    
    dredd.stdout.on('data', (data) => {
      const output = data.toString();
      stdout += output;
      console.log(output);
    });
    
    dredd.stderr.on('data', (data) => {
      const output = data.toString();
      stderr += output;
      console.error(output);
    });
    
    dredd.on('close', (code) => {
      const success = code === 0;
      const result = {
        success,
        code,
        stdout,
        stderr,
        reportPath,
        error: success ? null : `Dredd exited with code ${code}`
      };
      
      resolve(result);
    });
    
    dredd.on('error', (error) => {
      reject(new Error(`Failed to start Dredd: ${error.message}`));
    });
  });
}

/**
 * Validate test results against expected outcomes
 */
function validateTestResults(results) {
  const validation = {
    passed: [],
    failed: [],
    summary: {
      total: 0,
      passed: 0,
      failed: 0,
      passRate: 0
    }
  };
  
  // Parse results and validate against expected scenarios
  // This would be implemented based on the actual Dredd output format
  
  return validation;
}

/**
 * Generate test summary report
 */
function generateSummaryReport(results) {
  const timestamp = new Date().toISOString();
  const reportPath = path.join(__dirname, '..', 'test-results', 'contract-test-summary.json');
  
  const summary = {
    timestamp,
    scenarios: TEST_SCENARIOS,
    results,
    validation: validateTestResults(results)
  };
  
  fs.writeFileSync(reportPath, JSON.stringify(summary, null, 2));
  
  console.log(`📋 Summary report generated: ${reportPath}`);
  return summary;
}

/**
 * CLI interface
 */
if (require.main === module) {
  const args = process.argv.slice(2);
  const command = args[0];
  
  async function main() {
    try {
      let result;
      
      switch (command) {
        case 'all':
          result = await runAllTests();
          break;
        case 'positive':
          result = await runPositiveTests();
          break;
        case 'negative':
          result = await runNegativeTests();
          break;
        case 'security':
          result = await runSecurityTests();
          break;
        case 'specific':
          const scenarios = args.slice(1);
          if (scenarios.length === 0) {
            console.error('Please specify scenarios: P-1, P-2, N-1, S-1, etc.');
            process.exit(1);
          }
          result = await runSpecificTests(scenarios);
          break;
        default:
          console.log('Usage: node contract-test-runner.js <command> [options]');
          console.log('Commands:');
          console.log('  all       - Run all contract tests');
          console.log('  positive  - Run positive scenarios (P-1 to P-5)');
          console.log('  negative  - Run negative scenarios (N-1 to N-3)');
          console.log('  security  - Run security scenarios (S-1 to S-5)');
          console.log('  specific  - Run specific scenarios (e.g., P-1 N-2 S-3)');
          console.log('');
          console.log('Available scenarios:');
          Object.entries(TEST_SCENARIOS).forEach(([key, desc]) => {
            console.log(`  ${key}: ${desc}`);
          });
          process.exit(0);
      }
      
      if (result) {
        generateSummaryReport(result);
        process.exit(result.success ? 0 : 1);
      }
    } catch (error) {
      console.error('💥 Error:', error.message);
      process.exit(1);
    }
  }
  
  main();
}

module.exports = {
  runAllTests,
  runSpecificTests,
  runPositiveTests,
  runNegativeTests,
  runSecurityTests,
  TEST_SCENARIOS
};
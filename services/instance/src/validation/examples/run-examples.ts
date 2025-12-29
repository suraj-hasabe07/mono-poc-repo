/**
 * Test runner for validation examples
 */

import { runAllExamples } from './basic-usage';
import { demonstrateMonitoring } from './monitoring-example';

async function runExamples() {
  console.log('🚀 Running Validation System Examples\n');
  
  try {
    // Run basic usage examples
    console.log('=' .repeat(60));
    console.log('BASIC USAGE EXAMPLES');
    console.log('=' .repeat(60));
    await runAllExamples();
    
    console.log('\n\n');
    
    // Run monitoring examples
    console.log('=' .repeat(60));
    console.log('MONITORING AND LOGGING EXAMPLES');
    console.log('=' .repeat(60));
    await demonstrateMonitoring();
    
    console.log('\n✅ All examples completed successfully!');
  } catch (error) {
    console.error('❌ Example execution failed:', error);
    process.exit(1);
  }
}

// Run the examples
runExamples().catch(console.error);
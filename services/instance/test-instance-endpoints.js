/**
 * Test script for instance API endpoints
 * Tests the new instance management endpoints with validation
 */

const BASE_URL = 'http://localhost:3000';

async function testInstanceEndpoints() {
  console.log('Testing Instance API Endpoints...\n');

  // Test 1: Create instance
  console.log('1. Testing POST /api/instances (Create Instance)');
  try {
    const createResponse = await fetch(`${BASE_URL}/api/instances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        name: 'Test Instance',
        email: 'test@example.com',
        type: 'user_account',
        status: 'active'
      }),
    });

    const createResult = await createResponse.json();
    console.log('Status:', createResponse.status);
    console.log('Response:', JSON.stringify(createResult, null, 2));
    
    if (createResponse.ok) {
      console.log('✅ Instance creation successful');
      
      // Use the created instance ID for update tests
      const instanceId = createResult.id;
      
      // Test 2: Update instance
      console.log('\n2. Testing PATCH /api/instances/[id] (Update Instance)');
      const updateResponse = await fetch(`${BASE_URL}/api/instances/${instanceId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          data: {
            name: 'Updated Test Instance',
            email: 'updated@example.com'
          },
          modifiedProperties: ['name', 'email']
        }),
      });

      const updateResult = await updateResponse.json();
      console.log('Status:', updateResponse.status);
      console.log('Response:', JSON.stringify(updateResult, null, 2));
      
      if (updateResponse.ok) {
        console.log('✅ Instance update successful');
      } else {
        console.log('❌ Instance update failed');
      }

      // Test 3: State transition
      console.log('\n3. Testing PATCH /api/instances/[id]/state (State Transition)');
      const stateResponse = await fetch(`${BASE_URL}/api/instances/${instanceId}/state`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          state: 'inactive'
        }),
      });

      const stateResult = await stateResponse.json();
      console.log('Status:', stateResponse.status);
      console.log('Response:', JSON.stringify(stateResult, null, 2));
      
      if (stateResponse.ok) {
        console.log('✅ State transition successful');
      } else {
        console.log('❌ State transition failed');
      }
    } else {
      console.log('❌ Instance creation failed');
    }
  } catch (error) {
    console.error('Error testing endpoints:', error.message);
  }

  // Test 4: Invalid requests
  console.log('\n4. Testing validation error responses');
  
  // Test invalid create request
  try {
    const invalidResponse = await fetch(`${BASE_URL}/api/instances`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}), // Empty object should trigger validation
    });

    const invalidResult = await invalidResponse.json();
    console.log('Invalid create - Status:', invalidResponse.status);
    console.log('Invalid create - Response:', JSON.stringify(invalidResult, null, 2));
    
    if (invalidResponse.status === 400) {
      console.log('✅ Validation error handling working');
    } else {
      console.log('❌ Expected validation error');
    }
  } catch (error) {
    console.error('Error testing invalid request:', error.message);
  }
}

// Run tests if this script is executed directly
if (require.main === module) {
  testInstanceEndpoints().catch(console.error);
}

module.exports = { testInstanceEndpoints };
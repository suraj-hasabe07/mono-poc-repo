/**
 * Simple API test script
 */

const http = require('http');

const adminToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLWEiLCJyb2xlIjoiQURNSU4iLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYSIsImlhdCI6MTc2NTc3OTY5NSwiZXhwIjoxNzY1ODY2MDk1fQ.prEa0tQTE6xi4jQlGefAjl67MthWIFsSwaEQ5uRa2_Y';

function makeRequest(method, path, data, token) {
  return new Promise((resolve, reject) => {
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          headers: res.headers,
          body: body
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(JSON.stringify(data));
    }
    req.end();
  });
}

async function testAPI() {
  console.log('🧪 Testing Enhanced User CRUD API with ABAC...\n');

  try {
    // Test 1: Health check
    console.log('1. Testing health endpoint...');
    const health = await makeRequest('GET', '/health');
    console.log(`   Status: ${health.statusCode}`);
    console.log(`   Response: ${health.body}\n`);

    // Test 2: Create user with ADMIN token
    console.log('2. Creating user with ADMIN token...');
    const createData = {
      username: 'test_user_' + Date.now(),
      role: 'EMPLOYEE',
      status: 'ACTIVE'
    };
    const createResult = await makeRequest('POST', '/users', createData, adminToken);
    console.log(`   Status: ${createResult.statusCode}`);
    console.log(`   Response: ${createResult.body}\n`);

    if (createResult.statusCode === 201) {
      const createdUser = JSON.parse(createResult.body);
      
      // Test 3: Get user by ID
      console.log('3. Getting user by ID...');
      const getResult = await makeRequest('GET', `/users/${createdUser.id}`, null, adminToken);
      console.log(`   Status: ${getResult.statusCode}`);
      console.log(`   Response: ${getResult.body}\n`);

      // Test 4: List users
      console.log('4. Listing users...');
      const listResult = await makeRequest('GET', '/users?page=1&limit=10', null, adminToken);
      console.log(`   Status: ${listResult.statusCode}`);
      console.log(`   Response: ${listResult.body}\n`);

      // Test 5: Update user
      console.log('5. Updating user...');
      const updateData = { status: 'INACTIVE' };
      const updateResult = await makeRequest('PUT', `/users/${createdUser.id}`, updateData, adminToken);
      console.log(`   Status: ${updateResult.statusCode}`);
      console.log(`   Response: ${updateResult.body}\n`);

      // Test 6: Delete user
      console.log('6. Deleting user...');
      const deleteResult = await makeRequest('DELETE', `/users/${createdUser.id}`, null, adminToken);
      console.log(`   Status: ${deleteResult.statusCode}`);
      console.log(`   Response: ${deleteResult.body}\n`);
    }

    console.log('✅ API tests completed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testAPI();
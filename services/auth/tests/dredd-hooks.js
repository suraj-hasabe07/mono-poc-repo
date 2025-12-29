/**
 * Dredd Hooks for Auth Service User CRUD API Contract Testing
 * Requirements: 4.1, 4.2 - Configure Dredd with hooks for authentication and test data setup
 */

const hooks = require('hooks');
const jwt = require('jsonwebtoken');

// Test JWT secret (must match the one used in the application)
const TEST_JWT_SECRET = 'test-secret-key-for-property-testing';

// Test user data for consistent testing
const testUsers = new Map();
let testUserCounter = 1;

/**
 * Generate JWT token for testing
 */
function generateTestToken(role, userId = null, clientId = null) {
  const payload = {
    id: userId || `test-user-${role.toLowerCase()}-${Date.now()}`,
    role: role,
    client_id: clientId || `client_${role.toLowerCase()}`,
    iat: Math.floor(Date.now() / 1000),
    exp: Math.floor(Date.now() / 1000) + (60 * 60) // 1 hour from now
  };
  
  return jwt.sign(payload, TEST_JWT_SECRET);
}

/**
 * Create test user data
 */
function createTestUser(username = null, role = 'ADMIN', status = 'ACTIVE') {
  const user = {
    id: `test-user-id-${testUserCounter++}`,
    username: username || `testuser${testUserCounter}`,
    role: role,
    client_id: `client_${role.toLowerCase()}_${testUserCounter}`,
    status: status,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  
  testUsers.set(user.id, user);
  return user;
}

/**
 * Before all tests - setup global test data
 */
hooks.beforeAll((transactions, done) => {
  console.log('Setting up Dredd contract testing...');
  
  // Create some test users for GET operations
  const adminUser = createTestUser('admin_user', 'ADMIN', 'ACTIVE');
  const managerUser = createTestUser('manager_user', 'MANAGER', 'ACTIVE');
  const employeeUser = createTestUser('employee_user', 'EMPLOYEE', 'INACTIVE');
  
  // Store test user IDs for later use
  hooks.testUserIds = {
    admin: adminUser.id,
    manager: managerUser.id,
    employee: employeeUser.id
  };
  
  // Generate test tokens
  hooks.tokens = {
    admin: generateTestToken('ADMIN'),
    manager: generateTestToken('MANAGER'),
    employee: generateTestToken('EMPLOYEE'),
    expired: jwt.sign(
      { 
        id: 'expired-user', 
        role: 'ADMIN', 
        client_id: 'client_admin',
        exp: Math.floor(Date.now() / 1000) - 3600 // Expired 1 hour ago
      }, 
      TEST_JWT_SECRET
    ),
    invalid: jwt.sign(
      { 
        id: 'invalid-user', 
        role: 'ADMIN', 
        client_id: 'client_admin'
      }, 
      'wrong-secret' // Invalid signature
    )
  };
  
  console.log('Test data setup complete');
  done();
});

/**
 * Before each test - setup authentication and request data
 */
hooks.beforeEach((transaction, done) => {
  const { name, request } = transaction;
  
  // Set content type for all requests
  transaction.request.headers['Content-Type'] = 'application/json';
  
  // Add authentication based on test scenario
  if (name.includes('ADMIN') || name.includes('admin')) {
    transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  } else if (name.includes('MANAGER') || name.includes('manager')) {
    transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.manager}`;
  } else if (name.includes('EMPLOYEE') || name.includes('employee')) {
    transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.employee}`;
  } else if (name.includes('expired')) {
    transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.expired}`;
  } else if (name.includes('invalid')) {
    transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.invalid}`;
  } else if (name.includes('unauthorized') || name.includes('without token')) {
    // Don't add authorization header for unauthorized tests
  } else {
    // Default to admin token for most operations
    transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  }
  
  // Setup request body for POST and PUT operations
  if (request.method === 'POST' && request.uri.includes('/users')) {
    // Create user request
    const userData = {
      username: `dredd_user_${Date.now()}`,
      role: 'MANAGER',
      status: 'ACTIVE'
    };
    transaction.request.body = JSON.stringify(userData);
  } else if (request.method === 'PUT' && request.uri.includes('/users/')) {
    // Update user request
    const updateData = {
      username: `updated_user_${Date.now()}`,
      role: 'EMPLOYEE',
      status: 'INACTIVE'
    };
    transaction.request.body = JSON.stringify(updateData);
  }
  
  // Replace path parameters with actual test user IDs
  if (request.uri.includes('{id}')) {
    transaction.fullPath = transaction.fullPath.replace('{id}', hooks.testUserIds.admin);
    transaction.request.uri = transaction.request.uri.replace('{id}', hooks.testUserIds.admin);
  }
  
  done();
});

/**
 * Specific hooks for different test scenarios
 */

// P-1: POST /users (ADMIN) → 201
hooks.before('Users > Create a new user > 201', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.request.body = JSON.stringify({
    username: `p1_test_user_${Date.now()}`,
    role: 'MANAGER',
    status: 'ACTIVE'
  });
  done();
});

// P-2: GET /users/{id} (ADMIN) → 200
hooks.before('Users > Get user by ID > 200', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.fullPath = transaction.fullPath.replace('{id}', hooks.testUserIds.admin);
  transaction.request.uri = transaction.request.uri.replace('{id}', hooks.testUserIds.admin);
  done();
});

// P-3: GET /users (ADMIN) → 200
hooks.before('Users > List all users > 200', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  done();
});

// P-4: PUT /users/{id} (ADMIN) → 200
hooks.before('Users > Update user > 200', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.fullPath = transaction.fullPath.replace('{id}', hooks.testUserIds.admin);
  transaction.request.uri = transaction.request.uri.replace('{id}', hooks.testUserIds.admin);
  transaction.request.body = JSON.stringify({
    username: `p4_updated_user_${Date.now()}`,
    role: 'EMPLOYEE',
    status: 'ACTIVE'
  });
  done();
});

// P-5: DELETE /users/{id} (ADMIN) → 204
hooks.before('Users > Delete user > 204', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.fullPath = transaction.fullPath.replace('{id}', hooks.testUserIds.manager);
  transaction.request.uri = transaction.request.uri.replace('{id}', hooks.testUserIds.manager);
  done();
});

// N-1: POST missing username → 400
hooks.before('Users > Create a new user > 400', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.request.body = JSON.stringify({
    role: 'MANAGER',
    status: 'ACTIVE'
    // Missing username
  });
  done();
});

// N-2: POST invalid role → 400
hooks.before('Users > Create a new user > 400 > Invalid role', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.request.body = JSON.stringify({
    username: `invalid_role_user_${Date.now()}`,
    role: 'CEO', // Invalid role
    status: 'ACTIVE'
  });
  done();
});

// N-3: PUT attempt to modify ID → 400
hooks.before('Users > Update user > 400', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  transaction.fullPath = transaction.fullPath.replace('{id}', hooks.testUserIds.admin);
  transaction.request.uri = transaction.request.uri.replace('{id}', hooks.testUserIds.admin);
  transaction.request.body = JSON.stringify({
    id: 'new-id-attempt', // Attempting to modify immutable field
    username: `n3_user_${Date.now()}`,
    role: 'MANAGER'
  });
  done();
});

// S-1: GET /users (MANAGER) → 403
hooks.before('Users > List all users > 403', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.manager}`;
  done();
});

// S-2: POST /users (EMPLOYEE) → 403
hooks.before('Users > Create a new user > 403', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.employee}`;
  transaction.request.body = JSON.stringify({
    username: `s2_user_${Date.now()}`,
    role: 'MANAGER',
    status: 'ACTIVE'
  });
  done();
});

// S-3: PUT /users/{id} non-existent → 404
hooks.before('Users > Update user > 404', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.admin}`;
  const nonExistentId = '00000000-0000-0000-0000-000000000000';
  transaction.fullPath = transaction.fullPath.replace('{id}', nonExistentId);
  transaction.request.uri = transaction.request.uri.replace('{id}', nonExistentId);
  transaction.request.body = JSON.stringify({
    username: `s3_user_${Date.now()}`,
    role: 'MANAGER'
  });
  done();
});

// S-4: GET /users without token → 401
hooks.before('Users > List all users > 401', (transaction, done) => {
  // Don't add authorization header
  delete transaction.request.headers['Authorization'];
  done();
});

// S-5: PUT /users/{id} (MANAGER) → 403
hooks.before('Users > Update user > 403', (transaction, done) => {
  transaction.request.headers['Authorization'] = `Bearer ${hooks.tokens.manager}`;
  transaction.fullPath = transaction.fullPath.replace('{id}', hooks.testUserIds.admin);
  transaction.request.uri = transaction.request.uri.replace('{id}', hooks.testUserIds.admin);
  transaction.request.body = JSON.stringify({
    username: `s5_user_${Date.now()}`,
    role: 'EMPLOYEE'
  });
  done();
});

/**
 * After each test - cleanup and validation
 */
hooks.afterEach((transaction, done) => {
  const { name, real } = transaction;
  
  // Log test results for debugging
  if (real.statusCode !== transaction.expected.statusCode) {
    console.log(`Test failed: ${name}`);
    console.log(`Expected: ${transaction.expected.statusCode}, Got: ${real.statusCode}`);
    console.log(`Response: ${real.body}`);
  }
  
  done();
});

/**
 * After all tests - cleanup
 */
hooks.afterAll((transactions, done) => {
  console.log('Dredd contract testing completed');
  testUsers.clear();
  done();
});

module.exports = hooks;
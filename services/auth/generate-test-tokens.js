/**
 * JWT Token Generator for Testing
 * Run this script to generate fresh JWT tokens for Postman testing
 * 
 * Usage: node generate-test-tokens.js
 */

const jwt = require('jsonwebtoken');

// Test JWT secret (matches the one in the application)
const TEST_JWT_SECRET = 'test-secret-key-for-property-testing';

/**
 * Generate JWT token for a specific role with ABAC client_id
 */
function generateToken(role, userId, clientId, expiresIn = '24h') {
  const payload = {
    id: userId,
    role: role,
    client_id: clientId, // Required for ABAC tenant isolation
    iat: Math.floor(Date.now() / 1000)
  };
  
  // Add expiration based on expiresIn parameter
  if (expiresIn === '-1h') {
    payload.exp = Math.floor(Date.now() / 1000) - (60 * 60); // 1 hour ago (expired)
  } else {
    payload.exp = Math.floor(Date.now() / 1000) + (24 * 60 * 60); // 24 hours from now
  }
  
  return jwt.sign(payload, TEST_JWT_SECRET);
}

/**
 * Generate tokens for different tenants for ABAC testing
 */
function generateTenantTokens(tenantId) {
  return {
    admin: generateToken('ADMIN', `admin-${tenantId}`, `tenant-${tenantId}`),
    manager: generateToken('MANAGER', `manager-${tenantId}`, `tenant-${tenantId}`),
    employee: generateToken('EMPLOYEE', `employee-${tenantId}`, `tenant-${tenantId}`)
  };
}

/**
 * Generate all test tokens including ABAC tenant scenarios
 */
function generateAllTokens() {
  console.log('🔑 Generating JWT Tokens for User CRUD API Testing with ABAC Support\n');
  console.log('=' .repeat(70));
  
  // Generate tokens for primary tenant (tenant-a)
  const tenantA = generateTenantTokens('a');
  
  // Generate tokens for secondary tenant (tenant-b) for ABAC testing
  const tenantB = generateTenantTokens('b');
  
  // Legacy tokens for backward compatibility
  const adminToken = tenantA.admin;
  const managerToken = tenantA.manager;
  const employeeToken = tenantA.employee;
  
  // Generate expired token for testing
  const expiredToken = generateToken('ADMIN', 'expired-admin-user', 'tenant-a', '-1h');
  
  console.log('✅ ADMIN Token (for successful operations):');
  console.log(adminToken);
  console.log('\n📋 Copy this for Postman Authorization header:');
  console.log(`Bearer ${adminToken}`);
  
  console.log('\n' + '-'.repeat(60));
  
  console.log('\n🚫 MANAGER Token (for 403 testing):');
  console.log(managerToken);
  console.log('\n📋 Copy this for Postman Authorization header:');
  console.log(`Bearer ${managerToken}`);
  
  console.log('\n' + '-'.repeat(60));
  
  console.log('\n🚫 EMPLOYEE Token (for 403 testing):');
  console.log(employeeToken);
  console.log('\n📋 Copy this for Postman Authorization header:');
  console.log(`Bearer ${employeeToken}`);
  
  console.log('\n' + '-'.repeat(60));
  
  console.log('\n⏰ EXPIRED Token (for 401 testing):');
  console.log(expiredToken);
  console.log('\n📋 Copy this for Postman Authorization header:');
  console.log(`Bearer ${expiredToken}`);
  
  console.log('\n' + '='.repeat(70));
  console.log('\n🏢 TENANT A TOKENS (Primary Tenant):');
  console.log(`admin_token_a: ${tenantA.admin}`);
  console.log(`manager_token_a: ${tenantA.manager}`);
  console.log(`employee_token_a: ${tenantA.employee}`);
  
  console.log('\n🏢 TENANT B TOKENS (For ABAC Cross-Tenant Testing):');
  console.log(`admin_token_b: ${tenantB.admin}`);
  console.log(`manager_token_b: ${tenantB.manager}`);
  console.log(`employee_token_b: ${tenantB.employee}`);
  
  console.log('\n' + '='.repeat(70));
  console.log('\n📝 Postman Environment Variables:');
  console.log('Set these in your Postman environment or collection variables:');
  console.log(`admin_token: ${adminToken}`);
  console.log(`manager_token: ${managerToken}`);
  console.log(`employee_token: ${employeeToken}`);
  console.log(`expired_token: ${expiredToken}`);
  console.log(`admin_token_tenant_b: ${tenantB.admin}`);
  console.log(`manager_token_tenant_b: ${tenantB.manager}`);
  
  console.log('\n🚀 Ready for testing! Start your server with: npm run dev');
  console.log('📡 Server will be available at: http://localhost:3001');
  console.log('🏥 Health check endpoint: http://localhost:3001/health');
  console.log('\n🔒 ABAC Testing: Use tenant-b tokens to test cross-tenant access denial');
}

// Run the token generation
if (require.main === module) {
  try {
    generateAllTokens();
  } catch (error) {
    console.error('❌ Error generating tokens:', error.message);
    console.log('\n💡 Make sure you have jsonwebtoken installed:');
    console.log('npm install jsonwebtoken');
  }
}

module.exports = { generateToken, generateTenantTokens, generateAllTokens };
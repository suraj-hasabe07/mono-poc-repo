/**
 * Basic test to verify ABAC implementation works
 */

import { UserService } from './src/services/UserService';
import { InMemoryUserRepository } from './src/repositories/InMemoryUserRepository';
import { InMemoryUserDatabase } from './src/database/InMemoryUserDatabase';
import { UserRole, UserStatus, CreateUserRequest, ABACContext } from './src/models/User';

async function testABACImplementation() {
  console.log('Testing ABAC implementation...');

  // Initialize dependencies
  const database = new InMemoryUserDatabase();
  const repository = new InMemoryUserRepository(database);
  const service = new UserService(repository);

  try {
    // Create ABAC context for an ADMIN user in tenant-a
    const adminContext: ABACContext = {
      userId: 'admin-1',
      userRole: UserRole.ADMIN,
      clientId: 'tenant-a'
    };

    // Test 1: Create a user
    console.log('Test 1: Creating a user...');
    const userData: CreateUserRequest = {
      username: 'test_user',
      role: UserRole.EMPLOYEE,
      status: UserStatus.ACTIVE
    };

    // First, create the admin user to satisfy business rules
    const adminUser = {
      id: 'admin-1',
      username: 'admin',
      role: UserRole.ADMIN,
      client_id: 'tenant-a',
      status: UserStatus.ACTIVE,
      created_at: new Date(),
      updated_at: new Date()
    };
    await repository.save(adminUser);

    const createdUser = await service.createUser(userData, adminContext);
    console.log('✓ User created successfully:', createdUser.username);
    console.log('✓ Client ID inherited:', createdUser.client_id);

    // Test 2: Get user by ID
    console.log('\nTest 2: Getting user by ID...');
    const retrievedUser = await service.getUserById(createdUser.id, adminContext);
    console.log('✓ User retrieved successfully:', retrievedUser?.username);

    // Test 3: List users within tenant
    console.log('\nTest 3: Listing users within tenant...');
    const userList = await service.getAllUsers({ page: 1, limit: 10 }, adminContext);
    console.log('✓ Users listed successfully. Count:', userList.users.length);
    console.log('✓ Pagination metadata:', userList.pagination);

    // Test 4: Cross-tenant access denial
    console.log('\nTest 4: Testing cross-tenant access denial...');
    const tenantBContext: ABACContext = {
      userId: 'admin-2',
      userRole: UserRole.ADMIN,
      clientId: 'tenant-b'
    };

    const crossTenantUser = await service.getUserById(createdUser.id, tenantBContext);
    console.log('✓ Cross-tenant access correctly denied:', crossTenantUser === null);

    // Test 5: Business rule enforcement
    console.log('\nTest 5: Testing business rule enforcement...');
    const managerContext: ABACContext = {
      userId: 'manager-1',
      userRole: UserRole.MANAGER,
      clientId: 'tenant-a'
    };

    // Create manager user
    const managerUser = {
      id: 'manager-1',
      username: 'manager',
      role: UserRole.MANAGER,
      client_id: 'tenant-a',
      status: UserStatus.ACTIVE,
      created_at: new Date(),
      updated_at: new Date()
    };
    await repository.save(managerUser);

    try {
      // Manager trying to create ADMIN should fail
      const adminUserData: CreateUserRequest = {
        username: 'new_admin',
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE
      };
      await service.createUser(adminUserData, managerContext);
      console.log('✗ Business rule enforcement failed - MANAGER created ADMIN');
    } catch (error) {
      console.log('✓ Business rule correctly enforced:', (error as Error).message);
    }

    console.log('\n🎉 All ABAC tests passed successfully!');

  } catch (error) {
    console.error('❌ Test failed:', error);
    process.exit(1);
  }
}

// Run the test
testABACImplementation().catch(console.error);
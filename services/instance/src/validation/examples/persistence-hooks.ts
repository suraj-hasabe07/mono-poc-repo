/**
 * Example: Using ValidationMiddleware with pre-persistence hooks
 * 
 * This example demonstrates how to integrate validation before persistence
 * operations with transaction rollback on validation failure.
 */

import { ValidationEngine } from '../engine/ValidationEngine';
import { ValidationMiddleware, PersistenceOperation, TransactionContext } from '../middleware/ValidationMiddleware';
import { InMemoryRuleRepository } from '../rules/RuleRepository';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';

// Mock database and transaction implementation
class MockDatabase {
  private data: Map<string, any> = new Map();
  private transactionActive = false;

  async beginTransaction(): Promise<MockTransactionContext> {
    this.transactionActive = true;
    return new MockTransactionContext(this);
  }

  async insert(id: string, data: any): Promise<any> {
    if (!this.transactionActive) {
      throw new Error('No active transaction');
    }
    this.data.set(id, { ...data, id });
    return this.data.get(id);
  }

  async update(id: string, data: any): Promise<any> {
    if (!this.transactionActive) {
      throw new Error('No active transaction');
    }
    const existing = this.data.get(id);
    if (!existing) {
      throw new Error('Record not found');
    }
    const updated = { ...existing, ...data };
    this.data.set(id, updated);
    return updated;
  }

  commitTransaction(): void {
    this.transactionActive = false;
  }

  rollbackTransaction(): void {
    this.transactionActive = false;
    // In a real implementation, you'd revert changes made during the transaction
  }

  get(id: string): any {
    return this.data.get(id);
  }
}

class MockTransactionContext implements TransactionContext {
  constructor(private db: MockDatabase) {}

  async rollback(): Promise<void> {
    this.db.rollbackTransaction();
  }

  async commit(): Promise<void> {
    this.db.commitTransaction();
  }
}

// Example usage
export async function demonstratePersistenceHooks() {
  // Set up validation system
  const repository = new InMemoryRuleRepository();
  const validatorRegistry = createDefaultRegistry();
  const engine = new ValidationEngine(repository, validatorRegistry);
  const middleware = new ValidationMiddleware(engine);

  // Set up mock database
  const database = new MockDatabase();

  // Create a validation rule
  await repository.create({
    name: 'email-required',
    enabled: true,
    priority: 1,
    severity: 'error',
    targetProperties: ['email'],
    validator: {
      type: 'built-in',
      name: 'required',
      params: {},
    },
  });

  // Example 1: Instance creation with validation
  console.log('=== Example 1: Instance Creation ===');
  
  const createHook = middleware.createInstanceCreationHook();
  const transaction1 = await database.beginTransaction();

  const createOperation: PersistenceOperation<any> = {
    execute: async () => {
      return database.insert('user1', { email: 'user@example.com', name: 'John Doe' });
    }
  };

  try {
    const { result, validationResult } = await createHook(
      { email: 'user@example.com', name: 'John Doe' },
      createOperation,
      transaction1
    );

    if (result) {
      console.log('✅ Instance created successfully:', result);
      console.log('Validation result:', validationResult);
    } else {
      console.log('❌ Instance creation failed due to validation');
      console.log('Validation errors:', validationResult.errors);
    }
  } catch (error) {
    console.error('Error during creation:', error);
  }

  // Example 2: Instance creation with validation failure
  console.log('\n=== Example 2: Instance Creation with Validation Failure ===');
  
  const transaction2 = await database.beginTransaction();

  const failedCreateOperation: PersistenceOperation<any> = {
    execute: async () => {
      return database.insert('user2', { name: 'Jane Doe' }); // Missing required email
    }
  };

  try {
    const { result, validationResult } = await createHook(
      { name: 'Jane Doe' }, // Missing required email
      failedCreateOperation,
      transaction2
    );

    if (result) {
      console.log('✅ Instance created successfully:', result);
    } else {
      console.log('❌ Instance creation failed due to validation (expected)');
      console.log('Validation errors:', validationResult.errors.map(e => e.message));
    }
  } catch (error) {
    console.error('Error during creation:', error);
  }

  // Example 3: Instance update with validation
  console.log('\n=== Example 3: Instance Update ===');
  
  const updateHook = middleware.createInstanceUpdateHook();
  const transaction3 = await database.beginTransaction();

  // First create an instance to update
  const existingUser = await database.insert('user3', { email: 'existing@example.com', name: 'Existing User' });
  await transaction3.commit();

  const transaction4 = await database.beginTransaction();
  const updateOperation: PersistenceOperation<any> = {
    execute: async () => {
      return database.update('user3', { name: 'Updated Name' });
    }
  };

  try {
    const { result, validationResult } = await updateHook(
      { email: 'existing@example.com', name: 'Updated Name' },
      { email: 'existing@example.com', name: 'Existing User' },
      ['name'], // Only name was modified
      updateOperation,
      transaction4
    );

    if (result) {
      console.log('✅ Instance updated successfully:', result);
      console.log('Validation result:', validationResult);
    } else {
      console.log('❌ Instance update failed due to validation');
      console.log('Validation errors:', validationResult.errors);
    }
  } catch (error) {
    console.error('Error during update:', error);
  }

  // Example 4: Demonstrate transaction rollback
  console.log('\n=== Example 4: Transaction Rollback on Validation Failure ===');
  
  const transaction5 = await database.beginTransaction();

  const rollbackOperation: PersistenceOperation<any> = {
    execute: async () => {
      // This should not execute because validation will fail
      console.log('🚨 This should not be printed - persistence should not execute!');
      return database.insert('user4', { name: 'Should Not Exist' });
    }
  };

  try {
    const { result, validationResult } = await createHook(
      { name: 'No Email' }, // Missing required email - validation will fail
      rollbackOperation,
      transaction5
    );

    console.log('Transaction was properly rolled back on validation failure');
    console.log('Result:', result); // Should be null
    console.log('Validation errors:', validationResult.errors.map(e => e.message));
    
    // Verify the record was not created
    const shouldNotExist = database.get('user4');
    console.log('Record exists in database:', shouldNotExist ? 'YES (ERROR!)' : 'NO (CORRECT)');
  } catch (error) {
    console.error('Error during rollback test:', error);
  }
}

// Run the demonstration if this file is executed directly
if (require.main === module) {
  demonstratePersistenceHooks().catch(console.error);
}
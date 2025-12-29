/**
 * In-memory user database implementation
 * Provides Map-based storage with indexing and data consistency checks
 */

import { User, UserStatus } from '../models/User';
import { NotFoundError, ConflictError } from '../types/errors';

/**
 * In-memory database for user storage with ABAC tenant isolation and indexing
 */
export class InMemoryUserDatabase {
  /** Primary storage: user ID -> User object */
  private users: Map<string, User> = new Map();
  
  /** Tenant index: client_id -> Set of user IDs for ABAC enforcement */
  private tenantIndex: Map<string, Set<string>> = new Map();
  
  /** Username index: "client_id:username" -> user ID for tenant-scoped uniqueness */
  private usernameIndex: Map<string, string> = new Map();

  /**
   * Store a user in the database with tenant isolation
   * @param user User object to store
   * @throws ConflictError if username already exists within the same tenant
   */
  async store(user: User): Promise<void> {
    // Check tenant-scoped username uniqueness
    const usernameKey = `${user.client_id}:${user.username}`;
    if (this.usernameIndex.has(usernameKey)) {
      const existingUserId = this.usernameIndex.get(usernameKey);
      if (existingUserId !== user.id) {
        throw new ConflictError(`Username '${user.username}' already exists in tenant '${user.client_id}'`);
      }
    }

    // Store user and update indexes
    this.users.set(user.id, { ...user });
    this.usernameIndex.set(usernameKey, user.id);
    
    // Update tenant index
    if (!this.tenantIndex.has(user.client_id)) {
      this.tenantIndex.set(user.client_id, new Set());
    }
    this.tenantIndex.get(user.client_id)!.add(user.id);
  }

  /**
   * Retrieve a user by ID within a specific tenant (ABAC enforcement)
   * @param id User ID to retrieve
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @returns User object or null if not found or different tenant
   */
  async getById(id: string, clientId: string): Promise<User | null> {
    const user = this.users.get(id);
    if (!user || user.client_id !== clientId) {
      return null; // User not found or belongs to different tenant
    }
    return { ...user };
  }

  /**
   * Retrieve a user by username within a specific tenant
   * @param username Username to search for
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @returns User object or null if not found
   */
  async getByUsername(username: string, clientId: string): Promise<User | null> {
    const usernameKey = `${clientId}:${username}`;
    const userId = this.usernameIndex.get(usernameKey);
    if (!userId) {
      return null;
    }
    return this.getById(userId, clientId);
  }

  /**
   * Get all users within a specific tenant with pagination and optional status filter
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @param offset Number of records to skip
   * @param limit Maximum number of records to return
   * @param statusFilter Optional status filter
   * @returns Array of users within the tenant
   */
  async getAll(clientId: string, offset: number = 0, limit: number = 100, statusFilter?: UserStatus): Promise<User[]> {
    const tenantUserIds = this.tenantIndex.get(clientId) || new Set();
    const tenantUsers = Array.from(tenantUserIds)
      .map(id => this.users.get(id))
      .filter((user): user is User => user !== undefined);
    
    // Apply status filter if provided
    const filteredUsers = statusFilter 
      ? tenantUsers.filter(user => user.status === statusFilter)
      : tenantUsers;
    
    // Sort by created_at for consistent ordering
    filteredUsers.sort((a, b) => a.created_at.getTime() - b.created_at.getTime());
    
    // Apply pagination
    const paginatedUsers = filteredUsers.slice(offset, offset + limit);
    
    // Return deep copies to prevent external modification
    return paginatedUsers.map(user => ({ ...user }));
  }

  /**
   * Get all users within a specific tenant (without pagination)
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @returns Array of all users within the tenant
   */
  async getByTenant(clientId: string): Promise<User[]> {
    const tenantUserIds = this.tenantIndex.get(clientId) || new Set();
    return Array.from(tenantUserIds)
      .map(id => this.users.get(id))
      .filter((user): user is User => user !== undefined)
      .map(user => ({ ...user }));
  }

  /**
   * Update a user in the database within the same tenant
   * @param id User ID to update
   * @param updates Partial user data to update
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @returns Updated user object
   * @throws NotFoundError if user doesn't exist or is in different tenant
   * @throws ConflictError if username update conflicts with existing user in same tenant
   */
  async update(id: string, updates: Partial<User>, clientId: string): Promise<User> {
    const existingUser = this.users.get(id);
    if (!existingUser || existingUser.client_id !== clientId) {
      throw new NotFoundError(`User with ID '${id}' not found in tenant '${clientId}'`);
    }

    // Check tenant-scoped username uniqueness if username is being updated
    if (updates.username && updates.username !== existingUser.username) {
      const newUsernameKey = `${clientId}:${updates.username}`;
      const existingUserId = this.usernameIndex.get(newUsernameKey);
      if (existingUserId && existingUserId !== id) {
        throw new ConflictError(`Username '${updates.username}' already exists in tenant '${clientId}'`);
      }
    }

    // Create updated user object
    const updatedUser: User = {
      ...existingUser,
      ...updates,
      id: existingUser.id, // Ensure ID is immutable
      client_id: existingUser.client_id, // Ensure client_id is immutable
      created_at: existingUser.created_at, // Preserve creation timestamp
      updated_at: new Date() // Update timestamp
    };

    // Update username index if username changed
    if (updates.username && updates.username !== existingUser.username) {
      const oldUsernameKey = `${clientId}:${existingUser.username}`;
      const newUsernameKey = `${clientId}:${updates.username}`;
      this.usernameIndex.delete(oldUsernameKey);
      this.usernameIndex.set(newUsernameKey, id);
    }

    // Store updated user
    this.users.set(id, updatedUser);
    
    return { ...updatedUser };
  }

  /**
   * Delete a user from the database within the same tenant (sets status to DELETED)
   * @param id User ID to delete
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @returns true if user was deleted, false if not found or different tenant
   */
  async delete(id: string, clientId: string): Promise<boolean> {
    const user = this.users.get(id);
    if (!user || user.client_id !== clientId) {
      return false;
    }

    // Set status to DELETED instead of removing from database
    const deletedUser: User = {
      ...user,
      status: UserStatus.DELETED,
      updated_at: new Date()
    };

    this.users.set(id, deletedUser);
    return true;
  }

  /**
   * Get total count of users within a specific tenant
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @param statusFilter Optional status filter
   * @returns Total number of users in tenant
   */
  async count(clientId: string, statusFilter?: UserStatus): Promise<number> {
    const tenantUserIds = this.tenantIndex.get(clientId) || new Set();
    
    if (!statusFilter) {
      return tenantUserIds.size;
    }
    
    // Count users with specific status
    let count = 0;
    for (const userId of tenantUserIds) {
      const user = this.users.get(userId);
      if (user && user.status === statusFilter) {
        count++;
      }
    }
    return count;
  }

  /**
   * Check if a username exists within a specific tenant
   * @param username Username to check
   * @param clientId Client ID (tenant) for ABAC enforcement
   * @param excludeId Optional user ID to exclude from check (for updates)
   * @returns true if username exists within tenant
   */
  async usernameExists(username: string, clientId: string, excludeId?: string): Promise<boolean> {
    const usernameKey = `${clientId}:${username}`;
    const existingUserId = this.usernameIndex.get(usernameKey);
    if (!existingUserId) {
      return false;
    }
    
    // If excludeId is provided, ignore that user (for update operations)
    return excludeId ? existingUserId !== excludeId : true;
  }

  /**
   * Clear all data (for testing purposes)
   */
  async clear(): Promise<void> {
    this.users.clear();
    this.usernameIndex.clear();
    this.tenantIndex.clear();
  }

  /**
   * Get database statistics for monitoring
   */
  getStats(): { userCount: number; tenantCount: number; indexConsistency: boolean } {
    const userCount = this.users.size;
    const usernameIndexCount = this.usernameIndex.size;
    const tenantCount = this.tenantIndex.size;
    
    // Check index consistency
    const indexConsistency = userCount === usernameIndexCount;
    
    return {
      userCount,
      tenantCount,
      indexConsistency
    };
  }

  /**
   * Validate database integrity including ABAC tenant isolation
   * @returns Array of integrity issues found
   */
  validateIntegrity(): string[] {
    const issues: string[] = [];
    
    // Check that every user in primary storage has corresponding index entries
    for (const [userId, user] of this.users.entries()) {
      const usernameKey = `${user.client_id}:${user.username}`;
      const indexedUserId = this.usernameIndex.get(usernameKey);
      if (indexedUserId !== userId) {
        issues.push(`User ${userId} has inconsistent username index`);
      }
      
      // Check tenant index
      const tenantUsers = this.tenantIndex.get(user.client_id);
      if (!tenantUsers || !tenantUsers.has(userId)) {
        issues.push(`User ${userId} missing from tenant index for '${user.client_id}'`);
      }
    }
    
    // Check that every username index entry has a corresponding user
    for (const [usernameKey, userId] of this.usernameIndex.entries()) {
      const user = this.users.get(userId);
      if (!user) {
        issues.push(`Username index for '${usernameKey}' points to non-existent user ${userId}`);
      } else {
        const expectedKey = `${user.client_id}:${user.username}`;
        if (usernameKey !== expectedKey) {
          issues.push(`Username index inconsistency: '${usernameKey}' -> ${userId} but expected '${expectedKey}'`);
        }
      }
    }
    
    // Check tenant index integrity
    for (const [clientId, userIds] of this.tenantIndex.entries()) {
      for (const userId of userIds) {
        const user = this.users.get(userId);
        if (!user) {
          issues.push(`Tenant index for '${clientId}' references non-existent user ${userId}`);
        } else if (user.client_id !== clientId) {
          issues.push(`Tenant index inconsistency: user ${userId} in tenant '${clientId}' but user.client_id is '${user.client_id}'`);
        }
      }
    }
    
    return issues;
  }
}
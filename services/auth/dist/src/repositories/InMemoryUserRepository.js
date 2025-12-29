"use strict";
/**
 * In-memory implementation of UserRepository interface
 * Provides CRUD operations with pagination support
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.InMemoryUserRepository = void 0;
const InMemoryUserDatabase_1 = require("../database/InMemoryUserDatabase");
/**
 * In-memory user repository implementation with ABAC tenant isolation
 * Uses InMemoryUserDatabase for storage with tenant-scoped CRUD operations
 */
class InMemoryUserRepository {
    database;
    constructor(database) {
        this.database = database || new InMemoryUserDatabase_1.InMemoryUserDatabase();
    }
    /**
     * Save a new user to the database
     * @param user User entity to save
     * @returns Promise resolving to saved user with generated fields
     */
    async save(user) {
        await this.database.store(user);
        return { ...user };
    }
    /**
     * Find a user by their ID within a specific tenant
     * @param id User ID (UUID format)
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to user or null if not found or different tenant
     */
    async findById(id, clientId) {
        return this.database.getById(id, clientId);
    }
    /**
     * Find all users within a specific tenant with pagination and optional status filter
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param offset Number of records to skip
     * @param limit Maximum number of records to return
     * @param statusFilter Optional status filter
     * @returns Promise resolving to array of users within the tenant
     */
    async findAll(clientId, offset, limit, statusFilter) {
        // Validate pagination parameters
        if (offset < 0) {
            throw new Error('Offset must be non-negative');
        }
        if (limit <= 0 || limit > 100) {
            throw new Error('Limit must be between 1 and 100');
        }
        return this.database.getAll(clientId, offset, limit, statusFilter);
    }
    /**
     * Update an existing user within the same tenant
     * @param id User ID to update
     * @param user Partial user data to update
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to updated user
     * @throws NotFoundError if user doesn't exist or is in different tenant
     */
    async update(id, user, clientId) {
        // Ensure immutable fields are not included in updates
        const { id: _, client_id: __, created_at: ___, ...updateData } = user;
        return this.database.update(id, updateData, clientId);
    }
    /**
     * Delete a user by their ID within the same tenant (sets status to DELETED)
     * @param id User ID to delete
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to true if deleted, false if not found or different tenant
     */
    async delete(id, clientId) {
        return this.database.delete(id, clientId);
    }
    /**
     * Find a user by their username within a specific tenant
     * @param username Username to search for
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to user or null if not found
     */
    async findByUsername(username, clientId) {
        return this.database.getByUsername(username, clientId);
    }
    /**
     * Get total count of users within a specific tenant
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param statusFilter Optional status filter
     * @returns Promise resolving to total user count within tenant
     */
    async count(clientId, statusFilter) {
        return this.database.count(clientId, statusFilter);
    }
    /**
     * Check if a username already exists within a specific tenant
     * @param username Username to check
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param excludeId Optional user ID to exclude from check (for updates)
     * @returns Promise resolving to true if username exists within tenant
     */
    async usernameExists(username, clientId, excludeId) {
        return this.database.usernameExists(username, clientId, excludeId);
    }
    /**
     * Find all users within a specific tenant (without pagination)
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to array of all users within the tenant
     */
    async findByClientId(clientId) {
        return this.database.getByTenant(clientId);
    }
    /**
     * Clear all users (for testing purposes)
     */
    async clear() {
        await this.database.clear();
    }
    /**
     * Get repository statistics
     */
    getStats() {
        return this.database.getStats();
    }
    /**
     * Validate repository integrity
     * @returns Array of integrity issues found
     */
    validateIntegrity() {
        return this.database.validateIntegrity();
    }
}
exports.InMemoryUserRepository = InMemoryUserRepository;
//# sourceMappingURL=InMemoryUserRepository.js.map
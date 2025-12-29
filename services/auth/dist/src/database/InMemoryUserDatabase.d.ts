/**
 * In-memory user database implementation
 * Provides Map-based storage with indexing and data consistency checks
 */
import { User, UserStatus } from '../models/User';
/**
 * In-memory database for user storage with ABAC tenant isolation and indexing
 */
export declare class InMemoryUserDatabase {
    /** Primary storage: user ID -> User object */
    private users;
    /** Tenant index: client_id -> Set of user IDs for ABAC enforcement */
    private tenantIndex;
    /** Username index: "client_id:username" -> user ID for tenant-scoped uniqueness */
    private usernameIndex;
    /**
     * Store a user in the database with tenant isolation
     * @param user User object to store
     * @throws ConflictError if username already exists within the same tenant
     */
    store(user: User): Promise<void>;
    /**
     * Retrieve a user by ID within a specific tenant (ABAC enforcement)
     * @param id User ID to retrieve
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns User object or null if not found or different tenant
     */
    getById(id: string, clientId: string): Promise<User | null>;
    /**
     * Retrieve a user by username within a specific tenant
     * @param username Username to search for
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns User object or null if not found
     */
    getByUsername(username: string, clientId: string): Promise<User | null>;
    /**
     * Get all users within a specific tenant with pagination and optional status filter
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param offset Number of records to skip
     * @param limit Maximum number of records to return
     * @param statusFilter Optional status filter
     * @returns Array of users within the tenant
     */
    getAll(clientId: string, offset?: number, limit?: number, statusFilter?: UserStatus): Promise<User[]>;
    /**
     * Get all users within a specific tenant (without pagination)
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Array of all users within the tenant
     */
    getByTenant(clientId: string): Promise<User[]>;
    /**
     * Update a user in the database within the same tenant
     * @param id User ID to update
     * @param updates Partial user data to update
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Updated user object
     * @throws NotFoundError if user doesn't exist or is in different tenant
     * @throws ConflictError if username update conflicts with existing user in same tenant
     */
    update(id: string, updates: Partial<User>, clientId: string): Promise<User>;
    /**
     * Delete a user from the database within the same tenant (sets status to DELETED)
     * @param id User ID to delete
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns true if user was deleted, false if not found or different tenant
     */
    delete(id: string, clientId: string): Promise<boolean>;
    /**
     * Get total count of users within a specific tenant
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param statusFilter Optional status filter
     * @returns Total number of users in tenant
     */
    count(clientId: string, statusFilter?: UserStatus): Promise<number>;
    /**
     * Check if a username exists within a specific tenant
     * @param username Username to check
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param excludeId Optional user ID to exclude from check (for updates)
     * @returns true if username exists within tenant
     */
    usernameExists(username: string, clientId: string, excludeId?: string): Promise<boolean>;
    /**
     * Clear all data (for testing purposes)
     */
    clear(): Promise<void>;
    /**
     * Get database statistics for monitoring
     */
    getStats(): {
        userCount: number;
        tenantCount: number;
        indexConsistency: boolean;
    };
    /**
     * Validate database integrity including ABAC tenant isolation
     * @returns Array of integrity issues found
     */
    validateIntegrity(): string[];
}
//# sourceMappingURL=InMemoryUserDatabase.d.ts.map
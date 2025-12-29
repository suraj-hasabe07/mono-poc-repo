/**
 * User Repository interface defining data access operations
 * Manages persistence with in-memory storage for development
 */
import { User, UserStatus } from '../models/User';
export interface UserRepository {
    /**
     * Save a new user to the database
     * @param user User entity to save
     * @returns Promise resolving to saved user with generated fields
     */
    save(user: User): Promise<User>;
    /**
     * Find a user by their ID within a specific tenant
     * @param id User ID (UUID format)
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to user or null if not found or different tenant
     */
    findById(id: string, clientId: string): Promise<User | null>;
    /**
     * Find all users within a specific tenant with pagination and optional status filter
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param offset Number of records to skip
     * @param limit Maximum number of records to return
     * @param statusFilter Optional status filter
     * @returns Promise resolving to array of users within the tenant
     */
    findAll(clientId: string, offset: number, limit: number, statusFilter?: UserStatus): Promise<User[]>;
    /**
     * Update an existing user within the same tenant
     * @param id User ID to update
     * @param user Partial user data to update
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to updated user
     * @throws NotFoundError if user doesn't exist or is in different tenant
     */
    update(id: string, user: Partial<User>, clientId: string): Promise<User>;
    /**
     * Delete a user by their ID within the same tenant (sets status to DELETED)
     * @param id User ID to delete
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to true if deleted, false if not found or different tenant
     */
    delete(id: string, clientId: string): Promise<boolean>;
    /**
     * Find a user by their username within a specific tenant
     * @param username Username to search for
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to user or null if not found
     */
    findByUsername(username: string, clientId: string): Promise<User | null>;
    /**
     * Get total count of users within a specific tenant
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param statusFilter Optional status filter
     * @returns Promise resolving to total user count within tenant
     */
    count(clientId: string, statusFilter?: UserStatus): Promise<number>;
    /**
     * Check if a username already exists within a specific tenant
     * @param username Username to check
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @param excludeId Optional user ID to exclude from check (for updates)
     * @returns Promise resolving to true if username exists within tenant
     */
    usernameExists(username: string, clientId: string, excludeId?: string): Promise<boolean>;
    /**
     * Find all users within a specific tenant (without pagination)
     * @param clientId Client ID (tenant) for ABAC enforcement
     * @returns Promise resolving to array of all users within the tenant
     */
    findByClientId(clientId: string): Promise<User[]>;
}
//# sourceMappingURL=UserRepository.d.ts.map
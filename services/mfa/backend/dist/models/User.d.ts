export interface User {
    id: string;
    username: string;
    email: string;
    passwordHash: string;
    mfaSecret: string;
    createdAt: Date;
    updatedAt: Date;
}
export interface CreateUserInput {
    username: string;
    email: string;
    password: string;
    mfaSecret: string;
}
/**
 * Hash a password using bcrypt
 */
export declare function hashPassword(password: string): Promise<string>;
/**
 * Verify a password against a hash
 */
export declare function verifyPassword(password: string, hash: string): Promise<boolean>;
/**
 * Create a new user
 */
export declare function createUser(input: CreateUserInput): Promise<User>;
/**
 * Find a user by ID
 */
export declare function findUserById(userId: string): Promise<User | null>;
/**
 * Find a user by username
 */
export declare function findUserByUsername(username: string): Promise<User | null>;
/**
 * Find a user by email
 */
export declare function findUserByEmail(email: string): Promise<User | null>;
/**
 * Check if a user exists by username or email
 */
export declare function userExists(username: string, email: string): Promise<boolean>;
/**
 * Get all users (for testing purposes)
 */
export declare function getAllUsers(): Promise<User[]>;
/**
 * Delete a user by ID (for testing purposes)
 */
export declare function deleteUserById(userId: string): Promise<void>;
//# sourceMappingURL=User.d.ts.map
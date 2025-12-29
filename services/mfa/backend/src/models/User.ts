import { v4 as uuidv4 } from 'uuid';
import bcrypt from 'bcrypt';
import { queryOne, queryAll, query } from '../db/connection.js';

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

const BCRYPT_ROUNDS = 10;

/**
 * Validate email format
 */
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate password strength (minimum 8 characters)
 */
function isValidPassword(password: string): boolean {
  return password.length >= 8;
}

/**
 * Validate username format (3-50 characters, alphanumeric and underscore only)
 */
function isValidUsername(username: string): boolean {
  const usernameRegex = /^[a-zA-Z0-9_]{3,50}$/;
  return usernameRegex.test(username);
}

/**
 * Hash a password using bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Verify a password against a hash
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/**
 * Create a new user
 */
export async function createUser(input: CreateUserInput): Promise<User> {
  // Validate username format
  if (!isValidUsername(input.username)) {
    throw new Error('Invalid username format');
  }

  // Validate email format
  if (!isValidEmail(input.email)) {
    throw new Error('Invalid email format');
  }

  // Validate password strength
  if (!isValidPassword(input.password)) {
    throw new Error('Password must be at least 8 characters long');
  }

  const id = uuidv4();
  const passwordHash = await hashPassword(input.password);
  const now = new Date();

  const user = await queryOne<any>(
    `INSERT INTO users (id, username, email, password_hash, mfa_secret, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, username, email, password_hash as "passwordHash", mfa_secret as "mfaSecret", created_at as "createdAt", updated_at as "updatedAt"`,
    [id, input.username, input.email, passwordHash, input.mfaSecret, now, now]
  );

  if (!user) {
    throw new Error('Failed to create user');
  }

  return user as User;
}

/**
 * Find a user by ID
 */
export async function findUserById(userId: string): Promise<User | null> {
  const user = await queryOne<any>(
    `SELECT id, username, email, password_hash as "passwordHash", mfa_secret as "mfaSecret", created_at as "createdAt", updated_at as "updatedAt"
     FROM users WHERE id = $1`,
    [userId]
  );

  return user as User | null;
}

/**
 * Find a user by username
 */
export async function findUserByUsername(username: string): Promise<User | null> {
  const user = await queryOne<any>(
    `SELECT id, username, email, password_hash as "passwordHash", mfa_secret as "mfaSecret", created_at as "createdAt", updated_at as "updatedAt"
     FROM users WHERE username = $1`,
    [username]
  );

  return user as User | null;
}

/**
 * Find a user by email
 */
export async function findUserByEmail(email: string): Promise<User | null> {
  const user = await queryOne<any>(
    `SELECT id, username, email, password_hash as "passwordHash", mfa_secret as "mfaSecret", created_at as "createdAt", updated_at as "updatedAt"
     FROM users WHERE email = $1`,
    [email]
  );

  return user as User | null;
}

/**
 * Check if a user exists by username or email
 */
export async function userExists(username: string, email: string): Promise<boolean> {
  const result = await queryOne<{ exists: boolean }>(
    `SELECT EXISTS(SELECT 1 FROM users WHERE username = $1 OR email = $2) as exists`,
    [username, email]
  );

  return result?.exists ?? false;
}

/**
 * Get all users (for testing purposes)
 */
export async function getAllUsers(): Promise<User[]> {
  const users = await queryAll<any>(
    `SELECT id, username, email, password_hash as "passwordHash", mfa_secret as "mfaSecret", created_at as "createdAt", updated_at as "updatedAt"
     FROM users`
  );

  return users as User[];
}

/**
 * Delete a user by ID (for testing purposes)
 */
export async function deleteUserById(userId: string): Promise<void> {
  await query(`DELETE FROM users WHERE id = $1`, [userId]);
}

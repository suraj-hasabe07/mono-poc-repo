import { Pool } from 'pg';
import dotenv from 'dotenv';
import path from 'path';
// Load environment variables from .env file
dotenv.config({ path: path.resolve(process.cwd(), 'backend/.env') });
// Use DATABASE_URL if available, otherwise construct from individual env vars
const connectionString = process.env.DATABASE_URL ||
    `postgres://${process.env.DB_USER || 'postgres'}:${process.env.DB_PASSWORD || 'password'}@${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || '55432'}/${process.env.DB_NAME || 'auth-system-db'}`;
console.log('DB Connection String:', connectionString.replace(/:[^:]*@/, ':***@'));
const pool = new Pool({
    connectionString,
});
pool.on('error', (err) => {
    console.error('Unexpected error on idle client', err);
});
/**
 * Execute a query with error handling
 */
export async function query(text, params) {
    try {
        return await pool.query(text, params);
    }
    catch (error) {
        console.error('Database query error:', {
            query: text,
            error: error instanceof Error ? error.message : String(error),
        });
        throw error;
    }
}
/**
 * Execute a query and return the first row
 */
export async function queryOne(text, params) {
    const result = await query(text, params);
    return result.rows[0] || null;
}
/**
 * Execute a query and return all rows
 */
export async function queryAll(text, params) {
    const result = await query(text, params);
    return result.rows;
}
/**
 * Execute a transaction
 */
export async function transaction(callback) {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        const result = await callback(client);
        await client.query('COMMIT');
        return result;
    }
    catch (error) {
        await client.query('ROLLBACK');
        console.error('Transaction error:', error instanceof Error ? error.message : String(error));
        throw error;
    }
    finally {
        client.release();
    }
}
export default pool;
//# sourceMappingURL=connection.js.map
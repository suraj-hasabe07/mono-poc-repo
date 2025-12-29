import fs from 'fs';
import path from 'path';
import pool from './connection.js';
/**
 * Run database migrations
 */
export async function runMigrations() {
    const client = await pool.connect();
    try {
        const migrationPath = path.join(process.cwd(), 'src/db/migrations.sql');
        const migrationSQL = fs.readFileSync(migrationPath, 'utf-8');
        console.log('Running database migrations...');
        await client.query(migrationSQL);
        console.log('Database migrations completed successfully');
    }
    catch (error) {
        console.error('Migration error:', error instanceof Error ? error.message : String(error));
        throw error;
    }
    finally {
        client.release();
    }
}
/**
 * Initialize database connection and run migrations
 */
export async function initializeDatabase() {
    try {
        // Test connection
        const result = await pool.query('SELECT NOW()');
        console.log('Database connection successful');
        // Run migrations
        await runMigrations();
    }
    catch (error) {
        console.error('Failed to initialize database:', error instanceof Error ? error.message : String(error));
        throw error;
    }
}
//# sourceMappingURL=migrate.js.map
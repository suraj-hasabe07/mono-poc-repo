"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MigrationRunner = void 0;
const fs_1 = require("fs");
const path_1 = require("path");
class MigrationRunner {
    constructor(db) {
        this.db = db;
    }
    async initializeMigrationTable() {
        const createTableSql = `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id VARCHAR(255) PRIMARY KEY,
        filename VARCHAR(255) NOT NULL,
        applied_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      );
    `;
        try {
            await this.db.query(createTableSql);
        }
        catch (error) {
            throw new Error(`Failed to initialize migration table: ${error}`);
        }
    }
    async getAppliedMigrations() {
        try {
            const result = await this.db.query('SELECT id FROM schema_migrations ORDER BY applied_at');
            return result.rows.map((row) => row.id);
        }
        catch (error) {
            throw new Error(`Failed to get applied migrations: ${error}`);
        }
    }
    async runMigration(migration) {
        await this.db.transaction(async (client) => {
            try {
                // Execute the migration SQL
                await client.query(migration.sql);
                // Record the migration as applied
                await client.query('INSERT INTO schema_migrations (id, filename) VALUES ($1, $2)', [migration.id, migration.filename]);
                console.log(`Migration ${migration.id} applied successfully`);
            }
            catch (error) {
                throw new Error(`Failed to run migration ${migration.id}: ${error}`);
            }
        });
    }
    async runPendingMigrations() {
        await this.initializeMigrationTable();
        const appliedMigrations = await this.getAppliedMigrations();
        const availableMigrations = this.getAvailableMigrations();
        const pendingMigrations = availableMigrations.filter(migration => !appliedMigrations.includes(migration.id));
        if (pendingMigrations.length === 0) {
            console.log('No pending migrations to run');
            return;
        }
        console.log(`Running ${pendingMigrations.length} pending migrations...`);
        for (const migration of pendingMigrations) {
            await this.runMigration(migration);
        }
        console.log('All migrations completed successfully');
    }
    getAvailableMigrations() {
        const migrationsDir = (0, path_1.join)(__dirname, 'migrations');
        const migrations = [];
        try {
            // For now, we'll manually define the migration
            // In a real application, you'd scan the migrations directory
            const migrationFile = '001_create_business_object_schemas.sql';
            const migrationPath = (0, path_1.join)(migrationsDir, migrationFile);
            const sql = (0, fs_1.readFileSync)(migrationPath, 'utf8');
            migrations.push({
                id: '001_create_business_object_schemas',
                filename: migrationFile,
                sql: sql
            });
            return migrations.sort((a, b) => a.id.localeCompare(b.id));
        }
        catch (error) {
            throw new Error(`Failed to load migrations: ${error}`);
        }
    }
    async rollbackMigration(migrationId) {
        // Basic rollback - in production you'd want more sophisticated rollback handling
        await this.db.transaction(async (client) => {
            try {
                await client.query('DELETE FROM schema_migrations WHERE id = $1', [migrationId]);
                console.log(`Migration ${migrationId} rolled back`);
            }
            catch (error) {
                throw new Error(`Failed to rollback migration ${migrationId}: ${error}`);
            }
        });
    }
    async validateDatabaseSchema() {
        try {
            // Check if the business_object_schemas table exists with correct structure
            const tableCheck = await this.db.query(`
        SELECT column_name, data_type, is_nullable
        FROM information_schema.columns
        WHERE table_name = 'business_object_schemas'
        ORDER BY ordinal_position
      `);
            if (tableCheck.rows.length === 0) {
                return false;
            }
            // Check if required indexes exist
            const indexCheck = await this.db.query(`
        SELECT indexname
        FROM pg_indexes
        WHERE tablename = 'business_object_schemas'
      `);
            const requiredIndexes = [
                'idx_schemas_name',
                'idx_schemas_version',
                'idx_schemas_definition'
            ];
            const existingIndexes = indexCheck.rows.map((row) => row.indexname);
            const missingIndexes = requiredIndexes.filter(index => !existingIndexes.includes(index));
            return missingIndexes.length === 0;
        }
        catch (error) {
            console.error('Schema validation failed:', error);
            return false;
        }
    }
}
exports.MigrationRunner = MigrationRunner;
//# sourceMappingURL=MigrationRunner.js.map
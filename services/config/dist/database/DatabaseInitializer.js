"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseInitializer = void 0;
const DatabaseConnection_1 = require("./DatabaseConnection");
const MigrationRunner_1 = require("./MigrationRunner");
class DatabaseInitializer {
    constructor(config) {
        const dbConfig = config || DatabaseConnection_1.DatabaseConnection.getConfigFromEnvironment();
        this.db = DatabaseConnection_1.DatabaseConnection.getInstance(dbConfig);
        this.migrationRunner = new MigrationRunner_1.MigrationRunner(this.db);
    }
    async initialize() {
        try {
            console.log('Initializing database connection...');
            // Test database connection
            const isConnected = await this.db.testConnection();
            if (!isConnected) {
                throw new Error('Failed to establish database connection');
            }
            console.log('Database connection established successfully');
            // Run pending migrations
            console.log('Running database migrations...');
            await this.migrationRunner.runPendingMigrations();
            // Validate schema
            console.log('Validating database schema...');
            const isValid = await this.migrationRunner.validateDatabaseSchema();
            if (!isValid) {
                throw new Error('Database schema validation failed');
            }
            console.log('Database schema validation passed');
            console.log('Database initialization completed successfully');
        }
        catch (error) {
            console.error('Database initialization failed:', error);
            throw error;
        }
    }
    async cleanup() {
        await this.db.close();
    }
    getDatabaseConnection() {
        return this.db;
    }
    getMigrationRunner() {
        return this.migrationRunner;
    }
    async getConnectionStats() {
        return {
            isConnected: await this.db.testConnection(),
            poolStats: this.db.getPoolStats()
        };
    }
}
exports.DatabaseInitializer = DatabaseInitializer;
//# sourceMappingURL=DatabaseInitializer.js.map
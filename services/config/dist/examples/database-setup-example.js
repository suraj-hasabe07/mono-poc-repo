"use strict";
/**
 * Example demonstrating PostgreSQL database setup and connection management
 * This example shows how to initialize the database and handle connections
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.demonstrateDatabaseSetup = demonstrateDatabaseSetup;
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables from .env file
dotenv_1.default.config();
const DatabaseInitializer_1 = require("../database/DatabaseInitializer");
const DatabaseConnection_1 = require("../database/DatabaseConnection");
async function demonstrateDatabaseSetup() {
    console.log('=== Database Setup Example ===\n');
    try {
        // Example 1: Initialize database with environment configuration
        console.log('1. Initializing database with environment configuration...');
        const dbInitializer = new DatabaseInitializer_1.DatabaseInitializer();
        // This would normally connect to a real PostgreSQL database
        // For demo purposes, we'll show the configuration
        const config = DatabaseConnection_1.DatabaseConnection.getConfigFromEnvironment();
        console.log('Database configuration:', {
            host: config.host,
            port: config.port,
            database: config.database,
            username: config.username,
            // Don't log password in real applications
            maxConnections: config.maxConnections
        });
        // Example 2: Get connection stats
        console.log('\n2. Getting connection pool statistics...');
        const db = dbInitializer.getDatabaseConnection();
        const stats = db.getPoolStats();
        console.log('Connection pool stats:', stats);
        // Example 3: Demonstrate error handling
        console.log('\n3. Demonstrating error handling...');
        try {
            // This will fail gracefully if no database is available
            const isConnected = await db.testConnection();
            console.log('Database connection test result:', isConnected);
        }
        catch (error) {
            console.log('Connection test failed gracefully:', error instanceof Error ? error.message : 'Unknown error');
        }
        console.log('\n=== Database setup demonstration completed ===');
    }
    catch (error) {
        console.error('Database setup failed:', error instanceof Error ? error.message : 'Unknown error');
        console.log('This is expected if PostgreSQL is not running locally');
    }
}
// Run the example if this file is executed directly
if (require.main === module) {
    demonstrateDatabaseSetup().catch(console.error);
}
//# sourceMappingURL=database-setup-example.js.map
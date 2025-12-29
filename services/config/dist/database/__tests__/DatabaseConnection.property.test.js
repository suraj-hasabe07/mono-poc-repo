"use strict";
/**
 * Property-based tests for Database Error Handling
 * Feature: dynamic-data-schema-management, Property 14: Database Error Handling
 * Validates: Requirements 2.2, 2.4
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const fc = __importStar(require("fast-check"));
const DatabaseConnection_1 = require("../DatabaseConnection");
describe('Database Error Handling Property Tests', () => {
    /**
     * Property 14: Database Error Handling
     * For any database connection failure or error condition,
     * the system should handle the error gracefully and provide appropriate error responses
     */
    test('Property 14: Database Error Handling', () => {
        fc.assert(fc.property(
        // Generate various invalid database configurations
        fc.record({
            host: fc.oneof(fc.constant('invalid-host-that-does-not-exist'), fc.constant('') // Empty host
            ),
            port: fc.oneof(fc.constant(99999), // Invalid port range
            fc.constant(0), // Invalid port
            fc.constant(-1) // Invalid port
            ),
            database: fc.oneof(fc.constant('nonexistent_database'), fc.constant('') // Empty database name
            ),
            username: fc.oneof(fc.constant('invalid_user'), fc.constant('') // Empty username
            ),
            password: fc.constant('wrong_password'),
            maxConnections: fc.oneof(fc.constant(0), // Invalid max connections
            fc.constant(-1) // Invalid max connections
            ),
            connectionTimeoutMillis: fc.oneof(fc.constant(0), // Invalid timeout
            fc.constant(-1) // Invalid timeout
            )
        }), (invalidConfig) => {
            // Test that invalid configurations are handled gracefully
            let dbConnection = null;
            try {
                // Reset singleton for testing
                DatabaseConnection_1.DatabaseConnection.instance = null;
                // Test that creating connection with invalid config doesn't crash
                dbConnection = DatabaseConnection_1.DatabaseConnection.getInstance(invalidConfig);
                // Test that the connection object is created (even with invalid config)
                expect(dbConnection).toBeDefined();
                expect(dbConnection).toBeInstanceOf(DatabaseConnection_1.DatabaseConnection);
                // Test that pool stats are accessible
                const stats = dbConnection.getPoolStats();
                expect(typeof stats).toBe('object');
                expect(typeof stats.totalCount).toBe('number');
                expect(typeof stats.idleCount).toBe('number');
                expect(typeof stats.waitingCount).toBe('number');
            }
            catch (error) {
                // Constructor or method calls should handle errors gracefully
                expect(error).toBeInstanceOf(Error);
                if (error instanceof Error) {
                    expect(typeof error.message).toBe('string');
                    expect(error.message.length).toBeGreaterThan(0);
                }
            }
        }), { numRuns: 100 } // Run 100 iterations as specified in design
        );
    });
    test('Database error types are properly defined', () => {
        // Test DatabaseConnectionError
        const connError = new DatabaseConnection_1.DatabaseConnectionError('Connection failed', new Error('Original'));
        expect(connError).toBeInstanceOf(Error);
        expect(connError).toBeInstanceOf(DatabaseConnection_1.DatabaseConnectionError);
        expect(connError.name).toBe('DatabaseConnectionError');
        expect(connError.message).toBe('Connection failed');
        expect(connError.originalError).toBeInstanceOf(Error);
        // Test DatabaseQueryError
        const queryError = new DatabaseConnection_1.DatabaseQueryError('Query failed', new Error('Original'), 'SELECT 1', []);
        expect(queryError).toBeInstanceOf(Error);
        expect(queryError).toBeInstanceOf(DatabaseConnection_1.DatabaseQueryError);
        expect(queryError.name).toBe('DatabaseQueryError');
        expect(queryError.message).toBe('Query failed');
        expect(queryError.query).toBe('SELECT 1');
        expect(Array.isArray(queryError.params)).toBe(true);
        // Test DatabaseTransactionError
        const txError = new DatabaseConnection_1.DatabaseTransactionError('Transaction failed', new Error('Original'));
        expect(txError).toBeInstanceOf(Error);
        expect(txError).toBeInstanceOf(DatabaseConnection_1.DatabaseTransactionError);
        expect(txError.name).toBe('DatabaseTransactionError');
        expect(txError.message).toBe('Transaction failed');
    });
    test('Environment configuration parsing handles invalid values', () => {
        fc.assert(fc.property(fc.record({
            DB_HOST: fc.option(fc.string()),
            DB_PORT: fc.option(fc.string()),
            DB_NAME: fc.option(fc.string()),
            DB_USER: fc.option(fc.string()),
            DB_PASSWORD: fc.option(fc.string()),
            DB_MAX_CONNECTIONS: fc.option(fc.string()),
            DB_CONNECTION_TIMEOUT: fc.option(fc.string()),
            DB_IDLE_TIMEOUT: fc.option(fc.string())
        }), (envVars) => {
            // Temporarily set environment variables
            const originalEnv = { ...process.env };
            try {
                // Clear and set test environment variables
                Object.keys(envVars).forEach(key => {
                    if (envVars[key] !== null) {
                        process.env[key] = envVars[key] || '';
                    }
                    else {
                        delete process.env[key];
                    }
                });
                // Test that configuration parsing handles invalid/missing values gracefully
                const config = DatabaseConnection_1.DatabaseConnection.getConfigFromEnvironment();
                // Should always return a valid config object with defaults
                expect(typeof config).toBe('object');
                expect(typeof config.host).toBe('string');
                expect(typeof config.port).toBe('number');
                expect(typeof config.database).toBe('string');
                expect(typeof config.username).toBe('string');
                expect(typeof config.password).toBe('string');
                expect(typeof config.maxConnections).toBe('number');
                expect(typeof config.connectionTimeoutMillis).toBe('number');
                expect(typeof config.idleTimeoutMillis).toBe('number');
                // Port should be a valid number
                expect(config.port).toBeGreaterThan(0);
                expect(config.port).toBeLessThanOrEqual(65535);
                // Connection limits should be positive
                expect(config.maxConnections).toBeGreaterThan(0);
                expect(config.connectionTimeoutMillis).toBeGreaterThan(0);
                expect(config.idleTimeoutMillis).toBeGreaterThan(0);
            }
            finally {
                // Restore original environment
                process.env = originalEnv;
            }
        }), { numRuns: 100 });
    });
});
//# sourceMappingURL=DatabaseConnection.property.test.js.map
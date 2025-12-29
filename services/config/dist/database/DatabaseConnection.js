"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DatabaseTransactionError = exports.DatabaseQueryError = exports.DatabaseConnectionError = exports.DatabaseConnection = void 0;
const pg_1 = require("pg");
class DatabaseConnection {
    constructor(config) {
        const poolConfig = {
            host: config.host,
            port: config.port,
            database: config.database,
            user: config.username,
            password: config.password,
            max: config.maxConnections || 20,
            connectionTimeoutMillis: config.connectionTimeoutMillis || 5000,
            idleTimeoutMillis: config.idleTimeoutMillis || 30000,
        };
        this.pool = new pg_1.Pool(poolConfig);
        // Configure retry settings
        this.retryConfig = {
            maxAttempts: config.retryAttempts || 3,
            baseDelayMs: config.retryDelayMs || 1000,
            maxDelayMs: 10000,
            backoffMultiplier: 2,
        };
        // Handle pool errors with enhanced logging
        this.pool.on("error", (err) => {
            this.logError("Unexpected error on idle client", err, {
                poolStats: this.getPoolStats(),
                timestamp: new Date().toISOString(),
            });
        });
        // Handle pool connection events
        this.pool.on("connect", (client) => {
            this.logInfo("New client connected", {
                poolStats: this.getPoolStats(),
                timestamp: new Date().toISOString(),
            });
        });
        this.pool.on("remove", (client) => {
            this.logInfo("Client removed from pool", {
                poolStats: this.getPoolStats(),
                timestamp: new Date().toISOString(),
            });
        });
    }
    static getInstance(config) {
        if (!DatabaseConnection.instance) {
            if (!config) {
                throw new Error("Database configuration required for first initialization");
            }
            DatabaseConnection.instance = new DatabaseConnection(config);
        }
        return DatabaseConnection.instance;
    }
    static getConfigFromEnvironment() {
        const parseIntWithDefault = (value, defaultValue) => {
            if (!value || value.trim() === "")
                return defaultValue;
            const parsed = parseInt(value.trim());
            return isNaN(parsed) || parsed <= 0 ? defaultValue : parsed;
        };
        return {
            host: process.env.DB_HOST || "localhost",
            port: parseIntWithDefault(process.env.DB_PORT, 5432),
            database: process.env.DB_NAME || "schema_management",
            username: process.env.DB_USER || "postgres",
            password: process.env.DB_PASSWORD || "password",
            maxConnections: parseIntWithDefault(process.env.DB_MAX_CONNECTIONS, 20),
            connectionTimeoutMillis: parseIntWithDefault(process.env.DB_CONNECTION_TIMEOUT, 5000),
            idleTimeoutMillis: parseIntWithDefault(process.env.DB_IDLE_TIMEOUT, 30000),
            retryAttempts: parseIntWithDefault(process.env.DB_RETRY_ATTEMPTS, 3),
            retryDelayMs: parseIntWithDefault(process.env.DB_RETRY_DELAY_MS, 1000),
        };
    }
    async getClient() {
        return await this.executeWithRetry(async () => {
            try {
                const client = await this.pool.connect();
                return client;
            }
            catch (error) {
                this.logError("Failed to acquire database connection", error, {
                    poolStats: this.getPoolStats(),
                    timestamp: new Date().toISOString(),
                });
                throw new DatabaseConnectionError("Failed to acquire database connection", error);
            }
        }, "getClient");
    }
    async query(text, params) {
        return await this.executeWithRetry(async () => {
            const client = await this.getClient();
            try {
                const startTime = Date.now();
                const result = await client.query(text, params);
                const duration = Date.now() - startTime;
                this.logInfo("Query executed successfully", {
                    query: this.sanitizeQuery(text),
                    duration,
                    rowCount: result.rowCount,
                    timestamp: new Date().toISOString(),
                });
                return result;
            }
            catch (error) {
                this.logError("Database query failed", error, {
                    query: this.sanitizeQuery(text),
                    paramCount: params?.length || 0,
                    timestamp: new Date().toISOString(),
                });
                throw new DatabaseQueryError("Database query failed", error, text, params);
            }
            finally {
                client.release();
            }
        }, "query");
    }
    async transaction(callback) {
        return await this.executeWithRetry(async () => {
            const client = await this.getClient();
            const transactionId = this.generateTransactionId();
            try {
                this.logInfo("Transaction started", {
                    transactionId,
                    timestamp: new Date().toISOString(),
                });
                await client.query("BEGIN");
                const result = await callback(client);
                await client.query("COMMIT");
                this.logInfo("Transaction committed successfully", {
                    transactionId,
                    timestamp: new Date().toISOString(),
                });
                return result;
            }
            catch (error) {
                this.logError("Transaction failed, rolling back", error, {
                    transactionId,
                    timestamp: new Date().toISOString(),
                });
                try {
                    await client.query("ROLLBACK");
                    this.logInfo("Transaction rolled back successfully", {
                        transactionId,
                        timestamp: new Date().toISOString(),
                    });
                }
                catch (rollbackError) {
                    this.logError("Failed to rollback transaction", rollbackError, {
                        transactionId,
                        originalError: error instanceof Error ? error.message : String(error),
                        timestamp: new Date().toISOString(),
                    });
                }
                throw new DatabaseTransactionError("Transaction failed", error);
            }
            finally {
                client.release();
            }
        }, "transaction");
    }
    async testConnection() {
        try {
            console.log("Testing database connection...");
            const result = await this.query("SELECT 1 as test");
            console.log("Database connection test query result:", result.rows);
            const isHealthy = result.rows[0].test === 1;
            this.logInfo("Connection test completed", {
                healthy: isHealthy,
                poolStats: this.getPoolStats(),
                timestamp: new Date().toISOString(),
            });
            return isHealthy;
        }
        catch (error) {
            this.logError("Connection test failed", error, {
                poolStats: this.getPoolStats(),
                timestamp: new Date().toISOString(),
            });
            return false;
        }
    }
    async close() {
        try {
            this.logInfo("Closing database connection pool", {
                poolStats: this.getPoolStats(),
                timestamp: new Date().toISOString(),
            });
            await this.pool.end();
            this.logInfo("Database connection pool closed successfully", {
                timestamp: new Date().toISOString(),
            });
        }
        catch (error) {
            this.logError("Failed to close database connection pool", error, {
                timestamp: new Date().toISOString(),
            });
            throw error;
        }
    }
    getPoolStats() {
        return {
            totalCount: this.pool.totalCount,
            idleCount: this.pool.idleCount,
            waitingCount: this.pool.waitingCount,
        };
    }
    /**
     * Execute operation with retry logic and exponential backoff
     */
    async executeWithRetry(operation, operationName) {
        let lastError;
        for (let attempt = 1; attempt <= this.retryConfig.maxAttempts; attempt++) {
            try {
                return await operation();
            }
            catch (error) {
                lastError = error;
                // Don't retry for certain types of errors
                if (!this.shouldRetry(error)) {
                    throw error;
                }
                if (attempt === this.retryConfig.maxAttempts) {
                    this.logError(`Operation ${operationName} failed after ${attempt} attempts`, error, {
                        totalAttempts: attempt,
                        timestamp: new Date().toISOString(),
                    });
                    throw error;
                }
                const delay = Math.min(this.retryConfig.baseDelayMs *
                    Math.pow(this.retryConfig.backoffMultiplier, attempt - 1), this.retryConfig.maxDelayMs);
                this.logInfo(`Operation ${operationName} failed, retrying in ${delay}ms`, {
                    attempt,
                    maxAttempts: this.retryConfig.maxAttempts,
                    error: error instanceof Error ? error.message : String(error),
                    timestamp: new Date().toISOString(),
                });
                await this.sleep(delay);
            }
        }
        throw lastError;
    }
    /**
     * Determine if an error should trigger a retry
     */
    shouldRetry(error) {
        // Retry on connection errors
        if (error.code === "ECONNREFUSED" ||
            error.code === "ENOTFOUND" ||
            error.code === "ETIMEDOUT" ||
            error.code === "ECONNRESET") {
            return true;
        }
        // Retry on certain PostgreSQL errors
        if (error.code === "53300" || // too_many_connections
            error.code === "53400" || // configuration_limit_exceeded
            error.code === "08006" || // connection_failure
            error.code === "08001") {
            // sqlclient_unable_to_establish_sqlconnection
            return true;
        }
        // Don't retry on syntax errors, constraint violations, etc.
        return false;
    }
    /**
     * Sleep for specified milliseconds
     */
    sleep(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    /**
     * Generate unique transaction ID for logging
     */
    generateTransactionId() {
        return `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
    /**
     * Sanitize query for logging (remove sensitive data)
     */
    sanitizeQuery(query) {
        // Remove potential sensitive data from query for logging
        return query.replace(/\$\d+/g, "?").substring(0, 200);
    }
    /**
     * Enhanced logging with structured data
     */
    logInfo(message, data) {
        console.log(JSON.stringify({
            level: "info",
            message,
            component: "DatabaseConnection",
            ...data,
        }));
    }
    /**
     * Enhanced error logging with structured data
     */
    logError(message, error, data) {
        console.error(JSON.stringify({
            level: "error",
            message,
            component: "DatabaseConnection",
            error: {
                name: error.name,
                message: error.message,
                code: error.code,
                stack: process.env.NODE_ENV === "development" ? error.stack : undefined,
            },
            ...data,
        }));
    }
}
exports.DatabaseConnection = DatabaseConnection;
// Custom error classes for better error handling
class DatabaseConnectionError extends Error {
    constructor(message, originalError) {
        super(message);
        this.originalError = originalError;
        this.name = "DatabaseConnectionError";
    }
}
exports.DatabaseConnectionError = DatabaseConnectionError;
class DatabaseQueryError extends Error {
    constructor(message, originalError, query, params) {
        super(message);
        this.originalError = originalError;
        this.query = query;
        this.params = params;
        this.name = "DatabaseQueryError";
    }
}
exports.DatabaseQueryError = DatabaseQueryError;
class DatabaseTransactionError extends Error {
    constructor(message, originalError) {
        super(message);
        this.originalError = originalError;
        this.name = "DatabaseTransactionError";
    }
}
exports.DatabaseTransactionError = DatabaseTransactionError;
//# sourceMappingURL=DatabaseConnection.js.map
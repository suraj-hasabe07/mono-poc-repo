import { PoolClient } from "pg";
export interface DatabaseConfig {
    host: string;
    port: number;
    database: string;
    username: string;
    password: string;
    maxConnections?: number;
    connectionTimeoutMillis?: number;
    idleTimeoutMillis?: number;
    retryAttempts?: number;
    retryDelayMs?: number;
}
export interface RetryConfig {
    maxAttempts: number;
    baseDelayMs: number;
    maxDelayMs: number;
    backoffMultiplier: number;
}
export declare class DatabaseConnection {
    private pool;
    private static instance;
    private retryConfig;
    private constructor();
    static getInstance(config?: DatabaseConfig): DatabaseConnection;
    static getConfigFromEnvironment(): DatabaseConfig;
    getClient(): Promise<PoolClient>;
    query(text: string, params?: any[]): Promise<any>;
    transaction<T>(callback: (client: PoolClient) => Promise<T>): Promise<T>;
    testConnection(): Promise<boolean>;
    close(): Promise<void>;
    getPoolStats(): {
        totalCount: number;
        idleCount: number;
        waitingCount: number;
    };
    /**
     * Execute operation with retry logic and exponential backoff
     */
    private executeWithRetry;
    /**
     * Determine if an error should trigger a retry
     */
    private shouldRetry;
    /**
     * Sleep for specified milliseconds
     */
    private sleep;
    /**
     * Generate unique transaction ID for logging
     */
    private generateTransactionId;
    /**
     * Sanitize query for logging (remove sensitive data)
     */
    private sanitizeQuery;
    /**
     * Enhanced logging with structured data
     */
    private logInfo;
    /**
     * Enhanced error logging with structured data
     */
    private logError;
}
export declare class DatabaseConnectionError extends Error {
    originalError?: any | undefined;
    constructor(message: string, originalError?: any | undefined);
}
export declare class DatabaseQueryError extends Error {
    originalError?: any | undefined;
    query?: string | undefined;
    params?: any[] | undefined;
    constructor(message: string, originalError?: any | undefined, query?: string | undefined, params?: any[] | undefined);
}
export declare class DatabaseTransactionError extends Error {
    originalError?: any | undefined;
    constructor(message: string, originalError?: any | undefined);
}
//# sourceMappingURL=DatabaseConnection.d.ts.map
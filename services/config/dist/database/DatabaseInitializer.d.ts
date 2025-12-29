import { DatabaseConnection, DatabaseConfig } from './DatabaseConnection';
import { MigrationRunner } from './MigrationRunner';
export declare class DatabaseInitializer {
    private db;
    private migrationRunner;
    constructor(config?: DatabaseConfig);
    initialize(): Promise<void>;
    cleanup(): Promise<void>;
    getDatabaseConnection(): DatabaseConnection;
    getMigrationRunner(): MigrationRunner;
    getConnectionStats(): Promise<{
        isConnected: boolean;
        poolStats: {
            totalCount: number;
            idleCount: number;
            waitingCount: number;
        };
    }>;
}
//# sourceMappingURL=DatabaseInitializer.d.ts.map
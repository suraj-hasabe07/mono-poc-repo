import { DatabaseConnection } from './DatabaseConnection';
export interface Migration {
    id: string;
    filename: string;
    sql: string;
    appliedAt?: Date;
}
export declare class MigrationRunner {
    private db;
    constructor(db: DatabaseConnection);
    initializeMigrationTable(): Promise<void>;
    getAppliedMigrations(): Promise<string[]>;
    runMigration(migration: Migration): Promise<void>;
    runPendingMigrations(): Promise<void>;
    private getAvailableMigrations;
    rollbackMigration(migrationId: string): Promise<void>;
    validateDatabaseSchema(): Promise<boolean>;
}
//# sourceMappingURL=MigrationRunner.d.ts.map
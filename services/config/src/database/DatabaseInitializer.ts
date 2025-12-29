import { DatabaseConnection, DatabaseConfig } from './DatabaseConnection';
import { MigrationRunner } from './MigrationRunner';

export class DatabaseInitializer {
  private db: DatabaseConnection;
  private migrationRunner: MigrationRunner;

  constructor(config?: DatabaseConfig) {
    const dbConfig = config || DatabaseConnection.getConfigFromEnvironment();
    this.db = DatabaseConnection.getInstance(dbConfig);
    this.migrationRunner = new MigrationRunner(this.db);
  }

  public async initialize(): Promise<void> {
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
    } catch (error) {
      console.error('Database initialization failed:', error);
      throw error;
    }
  }

  public async cleanup(): Promise<void> {
    await this.db.close();
  }

  public getDatabaseConnection(): DatabaseConnection {
    return this.db;
  }

  public getMigrationRunner(): MigrationRunner {
    return this.migrationRunner;
  }

  public async getConnectionStats() {
    return {
      isConnected: await this.db.testConnection(),
      poolStats: this.db.getPoolStats()
    };
  }
}
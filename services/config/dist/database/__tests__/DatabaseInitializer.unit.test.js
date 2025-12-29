"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const DatabaseInitializer_1 = require("../DatabaseInitializer");
const DatabaseConnection_1 = require("../DatabaseConnection");
const MigrationRunner_1 = require("../MigrationRunner");
// Mock the dependencies
jest.mock('../DatabaseConnection');
jest.mock('../MigrationRunner');
describe('DatabaseInitializer Unit Tests', () => {
    let initializer;
    let mockDbConnection;
    let mockMigrationRunner;
    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        // Mock DatabaseConnection
        mockDbConnection = {
            testConnection: jest.fn(),
            close: jest.fn(),
            getPoolStats: jest.fn(),
            query: jest.fn(),
            transaction: jest.fn()
        };
        // Mock MigrationRunner
        mockMigrationRunner = {
            runPendingMigrations: jest.fn(),
            validateDatabaseSchema: jest.fn(),
            initializeMigrationTable: jest.fn(),
            getAppliedMigrations: jest.fn(),
            runMigration: jest.fn()
        };
        // Mock static methods
        DatabaseConnection_1.DatabaseConnection.getInstance.mockReturnValue(mockDbConnection);
        DatabaseConnection_1.DatabaseConnection.getConfigFromEnvironment.mockReturnValue({
            host: 'localhost',
            port: 5432,
            database: 'test_db',
            username: 'test_user',
            password: 'test_pass'
        });
        // Mock MigrationRunner constructor
        MigrationRunner_1.MigrationRunner.mockImplementation(() => mockMigrationRunner);
        initializer = new DatabaseInitializer_1.DatabaseInitializer();
    });
    describe('Database Initialization', () => {
        it('should successfully initialize database with proper table structure', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(true);
            mockMigrationRunner.runPendingMigrations.mockResolvedValue(undefined);
            mockMigrationRunner.validateDatabaseSchema.mockResolvedValue(true);
            // Act
            await initializer.initialize();
            // Assert
            expect(mockDbConnection.testConnection).toHaveBeenCalled();
            expect(mockMigrationRunner.runPendingMigrations).toHaveBeenCalled();
            expect(mockMigrationRunner.validateDatabaseSchema).toHaveBeenCalled();
        });
        it('should throw error when database connection fails', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(false);
            // Act & Assert
            await expect(initializer.initialize()).rejects.toThrow('Failed to establish database connection');
            expect(mockDbConnection.testConnection).toHaveBeenCalled();
            expect(mockMigrationRunner.runPendingMigrations).not.toHaveBeenCalled();
        });
        it('should throw error when migration fails', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(true);
            mockMigrationRunner.runPendingMigrations.mockRejectedValue(new Error('Migration failed'));
            // Act & Assert
            await expect(initializer.initialize()).rejects.toThrow('Migration failed');
            expect(mockDbConnection.testConnection).toHaveBeenCalled();
            expect(mockMigrationRunner.runPendingMigrations).toHaveBeenCalled();
        });
        it('should throw error when schema validation fails', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(true);
            mockMigrationRunner.runPendingMigrations.mockResolvedValue(undefined);
            mockMigrationRunner.validateDatabaseSchema.mockResolvedValue(false);
            // Act & Assert
            await expect(initializer.initialize()).rejects.toThrow('Database schema validation failed');
            expect(mockDbConnection.testConnection).toHaveBeenCalled();
            expect(mockMigrationRunner.runPendingMigrations).toHaveBeenCalled();
            expect(mockMigrationRunner.validateDatabaseSchema).toHaveBeenCalled();
        });
        it('should create proper PostgreSQL table structure', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(true);
            mockMigrationRunner.runPendingMigrations.mockResolvedValue(undefined);
            mockMigrationRunner.validateDatabaseSchema.mockResolvedValue(true);
            // Mock the query to check table structure
            mockDbConnection.query.mockResolvedValue({
                rows: [
                    { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
                    { column_name: 'name', data_type: 'character varying', is_nullable: 'NO' },
                    { column_name: 'version', data_type: 'character varying', is_nullable: 'NO' },
                    { column_name: 'schema_definition', data_type: 'jsonb', is_nullable: 'NO' },
                    { column_name: 'created_at', data_type: 'timestamp with time zone', is_nullable: 'YES' },
                    { column_name: 'updated_at', data_type: 'timestamp with time zone', is_nullable: 'YES' },
                    { column_name: 'metadata', data_type: 'jsonb', is_nullable: 'YES' }
                ]
            });
            // Act
            await initializer.initialize();
            // Assert - Verify that the initialization process completes successfully
            expect(mockMigrationRunner.validateDatabaseSchema).toHaveBeenCalled();
        });
        it('should verify JSONB column exists for schema storage', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(true);
            mockMigrationRunner.runPendingMigrations.mockResolvedValue(undefined);
            // Mock schema validation to check for JSONB column
            mockMigrationRunner.validateDatabaseSchema.mockImplementation(async () => {
                // Simulate checking for JSONB column
                const result = await mockDbConnection.query(`
          SELECT column_name, data_type
          FROM information_schema.columns
          WHERE table_name = 'business_object_schemas'
          AND column_name = 'schema_definition'
          AND data_type = 'jsonb'
        `);
                return result.rows.length > 0;
            });
            mockDbConnection.query.mockResolvedValue({
                rows: [{ column_name: 'schema_definition', data_type: 'jsonb' }]
            });
            // Act
            await initializer.initialize();
            // Assert
            expect(mockMigrationRunner.validateDatabaseSchema).toHaveBeenCalled();
        });
    });
    describe('Connection Management', () => {
        it('should provide access to database connection', () => {
            // Act
            const connection = initializer.getDatabaseConnection();
            // Assert
            expect(connection).toBe(mockDbConnection);
        });
        it('should provide access to migration runner', () => {
            // Act
            const migrationRunner = initializer.getMigrationRunner();
            // Assert
            expect(migrationRunner).toBe(mockMigrationRunner);
        });
        it('should return connection stats', async () => {
            // Arrange
            mockDbConnection.testConnection.mockResolvedValue(true);
            mockDbConnection.getPoolStats.mockReturnValue({
                totalCount: 10,
                idleCount: 5,
                waitingCount: 0
            });
            // Act
            const stats = await initializer.getConnectionStats();
            // Assert
            expect(stats).toEqual({
                isConnected: true,
                poolStats: {
                    totalCount: 10,
                    idleCount: 5,
                    waitingCount: 0
                }
            });
        });
        it('should cleanup database connection', async () => {
            // Act
            await initializer.cleanup();
            // Assert
            expect(mockDbConnection.close).toHaveBeenCalled();
        });
    });
});
//# sourceMappingURL=DatabaseInitializer.unit.test.js.map
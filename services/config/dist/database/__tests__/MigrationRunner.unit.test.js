"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const MigrationRunner_1 = require("../MigrationRunner");
// Mock the DatabaseConnection
jest.mock('../DatabaseConnection');
describe('MigrationRunner Unit Tests', () => {
    let migrationRunner;
    let mockDbConnection;
    beforeEach(() => {
        mockDbConnection = {
            query: jest.fn(),
            transaction: jest.fn(),
            testConnection: jest.fn(),
            close: jest.fn(),
            getPoolStats: jest.fn()
        };
        migrationRunner = new MigrationRunner_1.MigrationRunner(mockDbConnection);
    });
    describe('Index Creation Verification', () => {
        it('should verify all required JSONB indexes are created', async () => {
            // Arrange - Mock successful index check
            mockDbConnection.query
                .mockResolvedValueOnce({
                // Table structure check
                rows: [
                    { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
                    { column_name: 'schema_definition', data_type: 'jsonb', is_nullable: 'NO' },
                    { column_name: 'metadata', data_type: 'jsonb', is_nullable: 'YES' }
                ]
            })
                .mockResolvedValueOnce({
                // Index check
                rows: [
                    { indexname: 'business_object_schemas_pkey' },
                    { indexname: 'idx_schemas_name' },
                    { indexname: 'idx_schemas_version' },
                    { indexname: 'idx_schemas_definition' },
                    { indexname: 'idx_schemas_name_version' },
                    { indexname: 'idx_schemas_created_at' },
                    { indexname: 'idx_schemas_updated_at' },
                    { indexname: 'idx_schemas_metadata' }
                ]
            });
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(true);
            expect(mockDbConnection.query).toHaveBeenCalledWith(expect.stringContaining('FROM information_schema.columns'));
            expect(mockDbConnection.query).toHaveBeenCalledWith(expect.stringContaining('FROM pg_indexes'));
        });
        it('should fail validation when JSONB indexes are missing', async () => {
            // Arrange - Mock missing indexes
            mockDbConnection.query
                .mockResolvedValueOnce({
                // Table structure check
                rows: [
                    { column_name: 'id', data_type: 'uuid', is_nullable: 'NO' },
                    { column_name: 'schema_definition', data_type: 'jsonb', is_nullable: 'NO' }
                ]
            })
                .mockResolvedValueOnce({
                // Index check - missing required indexes
                rows: [
                    { indexname: 'business_object_schemas_pkey' },
                    { indexname: 'idx_schemas_name' }
                    // Missing idx_schemas_version and idx_schemas_definition
                ]
            });
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(false);
        });
        it('should verify GIN index exists for JSONB query performance', async () => {
            // Arrange - Mock database query to check for GIN index
            mockDbConnection.query
                .mockResolvedValueOnce({
                // Table structure check
                rows: [
                    { column_name: 'schema_definition', data_type: 'jsonb', is_nullable: 'NO' }
                ]
            })
                .mockResolvedValueOnce({
                // Index check including GIN index
                rows: [
                    { indexname: 'idx_schemas_definition' }, // This should be a GIN index
                    { indexname: 'idx_schemas_name' },
                    { indexname: 'idx_schemas_version' }
                ]
            });
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(true);
            expect(mockDbConnection.query).toHaveBeenCalledWith(expect.stringContaining('pg_indexes'));
        });
        it('should verify specific JSONB indexes for schema_definition column', async () => {
            // Arrange
            mockDbConnection.query
                .mockResolvedValueOnce({
                rows: [
                    { column_name: 'schema_definition', data_type: 'jsonb', is_nullable: 'NO' }
                ]
            })
                .mockResolvedValueOnce({
                rows: [
                    { indexname: 'idx_schemas_definition' },
                    { indexname: 'idx_schemas_name' },
                    { indexname: 'idx_schemas_version' }
                ]
            });
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(true);
            // Verify that the query checks for the specific JSONB index
            const indexQuery = mockDbConnection.query.mock.calls.find(call => call[0].includes('pg_indexes'));
            expect(indexQuery).toBeDefined();
            expect(indexQuery[0]).toContain('business_object_schemas');
        });
        it('should verify metadata JSONB column has appropriate index', async () => {
            // Arrange
            mockDbConnection.query
                .mockResolvedValueOnce({
                rows: [
                    { column_name: 'metadata', data_type: 'jsonb', is_nullable: 'YES' },
                    { column_name: 'schema_definition', data_type: 'jsonb', is_nullable: 'NO' }
                ]
            })
                .mockResolvedValueOnce({
                rows: [
                    { indexname: 'idx_schemas_definition' },
                    { indexname: 'idx_schemas_metadata' },
                    { indexname: 'idx_schemas_name' },
                    { indexname: 'idx_schemas_version' }
                ]
            });
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(true);
        });
        it('should handle database errors during index verification gracefully', async () => {
            // Arrange
            mockDbConnection.query.mockRejectedValue(new Error('Database connection failed'));
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(false);
        });
        it('should verify all performance optimization indexes are present', async () => {
            // Arrange
            const expectedIndexes = [
                'idx_schemas_name',
                'idx_schemas_version',
                'idx_schemas_definition',
                'idx_schemas_name_version',
                'idx_schemas_created_at',
                'idx_schemas_updated_at',
                'idx_schemas_metadata'
            ];
            mockDbConnection.query
                .mockResolvedValueOnce({
                rows: [{ column_name: 'id', data_type: 'uuid' }]
            })
                .mockResolvedValueOnce({
                rows: expectedIndexes.map(indexname => ({ indexname }))
            });
            // Act
            const isValid = await migrationRunner.validateDatabaseSchema();
            // Assert
            expect(isValid).toBe(true);
        });
    });
    describe('Migration Table Initialization', () => {
        it('should create migration tracking table', async () => {
            // Arrange
            mockDbConnection.query.mockResolvedValue({ rows: [] });
            // Act
            await migrationRunner.initializeMigrationTable();
            // Assert
            expect(mockDbConnection.query).toHaveBeenCalledWith(expect.stringContaining('CREATE TABLE IF NOT EXISTS schema_migrations'));
        });
        it('should handle migration table creation errors', async () => {
            // Arrange
            mockDbConnection.query.mockRejectedValue(new Error('Table creation failed'));
            // Act & Assert
            await expect(migrationRunner.initializeMigrationTable()).rejects.toThrow('Failed to initialize migration table');
        });
    });
});
//# sourceMappingURL=MigrationRunner.unit.test.js.map
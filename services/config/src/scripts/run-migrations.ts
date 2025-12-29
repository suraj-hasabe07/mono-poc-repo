#!/usr/bin/env ts-node

/**
 * Database migration runner script
 * This script runs pending database migrations
 */

import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

import { DatabaseConnection } from '../database/DatabaseConnection';
import { MigrationRunner } from '../database/MigrationRunner';

async function runMigrations() {
  console.log('🚀 Starting database migrations...\n');

  try {
    // Get database configuration from environment
    const config = DatabaseConnection.getConfigFromEnvironment();
    console.log('Database configuration:', {
      host: config.host,
      port: config.port,
      database: config.database,
      username: config.username,
      // Don't log password
    });

    // Initialize database connection
    const db = DatabaseConnection.getInstance(config);

    // Test connection first
    console.log('\n📡 Testing database connection...');
    const isConnected = await db.testConnection();
    
    if (!isConnected) {
      console.error('❌ Database connection failed. Please check your configuration and ensure PostgreSQL is running.');
      process.exit(1);
    }

    console.log('✅ Database connection successful');

    // Run migrations
    console.log('\n📦 Running database migrations...');
    const migrationRunner = new MigrationRunner(db);
    await migrationRunner.runPendingMigrations();

    // Validate schema
    console.log('\n🔍 Validating database schema...');
    const isValid = await migrationRunner.validateDatabaseSchema();
    
    if (isValid) {
      console.log('✅ Database schema validation passed');
    } else {
      console.log('⚠️  Database schema validation failed - some indexes or tables may be missing');
    }

    // Close connection
    await db.close();
    
    console.log('\n🎉 Database migrations completed successfully!');

  } catch (error) {
    console.error('\n❌ Migration failed:', error instanceof Error ? error.message : 'Unknown error');
    
    if (error instanceof Error && error.message.includes('ECONNREFUSED')) {
      console.log('\n💡 Troubleshooting tips:');
      console.log('1. Make sure PostgreSQL is running');
      console.log('2. Check if the database exists');
      console.log('3. Verify connection settings in .env file');
      console.log('4. See README-DATABASE-SETUP.md for detailed setup instructions');
    }
    
    process.exit(1);
  }
}

// Run migrations if this file is executed directly
if (require.main === module) {
  runMigrations().catch(console.error);
}

export { runMigrations };
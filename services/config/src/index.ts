// Main entry point for Dynamic Data Schema Management API
import dotenv from 'dotenv';

// Load environment variables from .env file
dotenv.config();

import { Server } from './server';
import { DatabaseInitializer } from './database/DatabaseInitializer';

// Export for testing
export { Server } from './server';

async function startServer() {
  try {
    // Initialize database
    console.log('Initializing database...');
    const dbInitializer = new DatabaseInitializer();
    await dbInitializer.initialize();
    console.log('Database initialized successfully');

    // Start server
    const server = new Server();
    const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;
    
    server.start(port);
    
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Received SIGINT, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('Received SIGTERM, shutting down gracefully...');
  process.exit(0);
});

// Start the server
startServer();
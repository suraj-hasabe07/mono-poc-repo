// Example demonstrating API usage for Dynamic Data Schema Management
import { Server } from '../server';
import { DatabaseInitializer } from '../database/DatabaseInitializer';

async function demonstrateAPI() {
  try {
    console.log('Starting API demonstration...');
    
    // Initialize database
    const dbInitializer = new DatabaseInitializer();
    await dbInitializer.initialize();
    console.log('Database initialized');
    
    // Start server
    const server = new Server();
    const app = server.getApp();
    
    // Start listening on port 3001 for demo
    const port = 3001;
    const serverInstance = app.listen(port, () => {
      console.log(`Demo server running on port ${port}`);
      console.log('\nAPI Endpoints available:');
      console.log(`POST   http://localhost:${port}/schemas - Create a new schema`);
      console.log(`GET    http://localhost:${port}/schemas/{id} - Get schema by ID`);
      console.log(`GET    http://localhost:${port}/schemas - Get all schemas`);
      console.log(`PUT    http://localhost:${port}/schemas/{id} - Update schema`);
      console.log(`DELETE http://localhost:${port}/schemas/{id} - Delete schema`);
      console.log(`GET    http://localhost:${port}/health - Health check`);
      
      console.log('\nExample POST request body:');
      console.log(JSON.stringify({
        name: "UserProfile",
        version: "1.0.0",
        schema_definition: {
          type: "object",
          properties: {
            id: { type: "string" },
            name: { type: "string" },
            email: { type: "string" },
            preferences: {
              type: "object",
              properties: {
                theme: { type: "string" },
                notifications: { type: "boolean" }
              }
            }
          },
          required: ["id", "name", "email"]
        },
        metadata: {
          description: "User profile schema for B2B integration",
          author: "API Team",
          tags: ["user", "profile", "b2b"]
        }
      }, null, 2));
      
      console.log('\nPress Ctrl+C to stop the server');
    });
    
    // Handle graceful shutdown
    process.on('SIGINT', () => {
      console.log('\nShutting down server...');
      serverInstance.close(() => {
        console.log('Server stopped');
        process.exit(0);
      });
    });
    
  } catch (error) {
    console.error('Failed to start API demonstration:', error);
    process.exit(1);
  }
}

// Run the demonstration if this file is executed directly
if (require.main === module) {
  demonstrateAPI();
}

export { demonstrateAPI };
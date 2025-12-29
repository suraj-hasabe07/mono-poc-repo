"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Server = void 0;
// Main entry point for Dynamic Data Schema Management API
const dotenv_1 = __importDefault(require("dotenv"));
// Load environment variables from .env file
dotenv_1.default.config();
const server_1 = require("./server");
const DatabaseInitializer_1 = require("./database/DatabaseInitializer");
// Export for testing
var server_2 = require("./server");
Object.defineProperty(exports, "Server", { enumerable: true, get: function () { return server_2.Server; } });
async function startServer() {
    try {
        // Initialize database
        console.log('Initializing database...');
        const dbInitializer = new DatabaseInitializer_1.DatabaseInitializer();
        await dbInitializer.initialize();
        console.log('Database initialized successfully');
        // Start server
        const server = new server_1.Server();
        const port = process.env.PORT ? parseInt(process.env.PORT) : 3000;
        server.start(port);
    }
    catch (error) {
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
//# sourceMappingURL=index.js.map
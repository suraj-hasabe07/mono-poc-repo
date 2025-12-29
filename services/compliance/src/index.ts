/**
 * POC-6: Compliance, Multi-Currencies, and Notifications
 * Main entry point
 */

import express from 'express';
import path from 'path';
import { createRoutes } from './api/routes';
import { InstanceUpdateHandler } from './services/InstanceUpdateHandler';
import { AuditLogService } from './services/AuditLogService';
import { NotificationService } from './services/NotificationService';

export * from './models';
export * from './services/AuditLogService';
export * from './services/NotificationService';
export * from './services/InstanceUpdateHandler';
export * from './components/NotificationCenter';
export * from './components/PriceDisplay';

// Initialize services
const auditLogService = new AuditLogService();
const notificationService = new NotificationService();
const instanceHandler = new InstanceUpdateHandler(auditLogService, notificationService);

// Create Express app
const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Routes
app.use('/', createRoutes(instanceHandler, auditLogService, notificationService));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Serve index.html for root path
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Start server
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`POC-6 API server running on port ${PORT}`);
  });
}

export { app, auditLogService, notificationService, instanceHandler };

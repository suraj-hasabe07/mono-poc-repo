/**
 * Main application entry point for Auth Service with User CRUD API
 * SPEC-D1 compliant implementation following auth-spec.yaml
 */

import express, { Application, Request, Response, NextFunction } from 'express';
import { userRouter } from './routes/userRoutes';
import { handleAuthError } from './middleware/userAuth';
import { formatErrorResponse, HTTP_STATUS, STANDARD_HEADERS } from './utils/response-formatter';

/**
 * Create and configure Express application
 */
const createApp = (): Application => {
  const app = express();

  // Middleware for parsing JSON requests with error handling
  app.use(express.json({ 
    limit: '10mb',
    strict: true,
    type: 'application/json'
  }));
  app.use(express.urlencoded({ extended: true }));

  // Handle JSON parsing errors
  app.use((error: any, _req: Request, res: Response, next: NextFunction) => {
    if (error instanceof SyntaxError && 'body' in error) {
      // JSON parsing error
      const errorResponse = formatErrorResponse(
        'Invalid JSON in request body',
        HTTP_STATUS.BAD_REQUEST
      );
      return res.status(errorResponse.statusCode).json(errorResponse.error);
    }
    return next(error);
  });

  // Set standard headers for all responses
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.set(STANDARD_HEADERS);
    next();
  });

  // Health check endpoint
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'healthy',
      service: 'auth-service-user-crud',
      timestamp: new Date().toISOString()
    });
  });

  // Seeding endpoint for initial users (development only)
  app.post('/seed-initial-users', async (_req: Request, res: Response) => {
    try {
      // Import dependencies here to avoid circular imports
      const { DatabaseSingleton } = await import('./database/DatabaseSingleton');
      const { UserRole, UserStatus } = await import('./models/User');
      
      // Get the same database instance used by the user routes
      const dbSingleton = DatabaseSingleton.getInstance();
      const repository = dbSingleton.getRepository();
      
      // Create initial users for both tenants
      const initialUsers = [
        {
          id: 'admin-a',
          username: 'admin',
          role: UserRole.ADMIN,
          client_id: 'tenant-a',
          status: UserStatus.ACTIVE,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'manager-a',
          username: 'manager',
          role: UserRole.MANAGER,
          client_id: 'tenant-a',
          status: UserStatus.ACTIVE,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'employee-a',
          username: 'employee',
          role: UserRole.EMPLOYEE,
          client_id: 'tenant-a',
          status: UserStatus.ACTIVE,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          id: 'admin-b',
          username: 'admin',
          role: UserRole.ADMIN,
          client_id: 'tenant-b',
          status: UserStatus.ACTIVE,
          created_at: new Date(),
          updated_at: new Date()
        }
      ];

      // Save all initial users
      for (const user of initialUsers) {
        await repository.save(user);
      }

      res.status(200).json({
        message: 'Initial users seeded successfully',
        count: initialUsers.length,
        users: initialUsers.map(u => ({ id: u.id, username: u.username, role: u.role, client_id: u.client_id }))
      });
    } catch (error) {
      console.error('Seeding error:', error);
      res.status(500).json({
        error: 'Failed to seed initial users',
        details: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Mount user routes at /users
  app.use('/users', userRouter);

  // Handle authentication and authorization errors
  app.use(handleAuthError);

  // Global error handler for unhandled errors
  app.use((error: any, req: Request, res: Response, next: NextFunction) => {
    // Prevent sending multiple responses
    if (res.headersSent) {
      return next(error);
    }

    // Log error for debugging (in production, use proper logging)
    console.error('Unhandled error:', {
      message: error.message,
      stack: error.stack,
      url: req.url,
      method: req.method,
      timestamp: new Date().toISOString()
    });

    // Send standardized error response
    const errorResponse = formatErrorResponse(
      'Internal server error',
      HTTP_STATUS.INTERNAL_SERVER_ERROR
    );

    res.status(errorResponse.statusCode).json(errorResponse.error);
  });

  // Handle 404 for unknown routes
  app.use('*', (req: Request, res: Response) => {
    const errorResponse = formatErrorResponse(
      `Route ${req.method} ${req.originalUrl} not found`,
      HTTP_STATUS.NOT_FOUND
    );

    res.status(errorResponse.statusCode).json(errorResponse.error);
  });

  return app;
};

/**
 * Start the server
 */
const startServer = (): void => {
  const app = createApp();
  const PORT = process.env['PORT'] || 3000;

  app.listen(PORT, () => {
    console.log(`Auth Service with User CRUD API running on port ${PORT}`);
    console.log(`Health check available at http://localhost:${PORT}/health`);
    console.log(`User API endpoints available at http://localhost:${PORT}/users`);
  });
};

// Start server if this file is run directly
if (require.main === module) {
  startServer();
}

export { createApp, startServer };
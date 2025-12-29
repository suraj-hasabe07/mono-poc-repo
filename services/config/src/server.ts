// Express server setup for Dynamic Data Schema Management API
import express, { Application, Request, Response, NextFunction } from 'express';
import { SchemaController } from './api/controllers/SchemaController';
import { SimpleEnhancedController } from './api/controllers/SimpleEnhancedController';
import { RequestValidator } from './api/middleware/RequestValidator';
import { ResponseFormatter } from './api/utils/ResponseFormatter';
import { ErrorResponse } from './models/ApiModels';

export class Server {
  private app: Application;
  private schemaController: SchemaController;
  private enhancedController: SimpleEnhancedController;
  private requestValidator: RequestValidator;
  private responseFormatter: ResponseFormatter;

  constructor() {
    this.app = express();
    this.schemaController = new SchemaController();
    this.enhancedController = new SimpleEnhancedController();
    this.requestValidator = new RequestValidator();
    this.responseFormatter = new ResponseFormatter();
    
    this.setupMiddleware();
    this.setupRoutes();
    this.setupErrorHandling();
  }

  private setupMiddleware(): void {
    // Parse JSON bodies
    this.app.use(express.json({ limit: '10mb' }));
    
    // Parse URL-encoded bodies
    this.app.use(express.urlencoded({ extended: true }));
    
    // Add CORS headers
    this.app.use((req: Request, res: Response, next: NextFunction) => {
      res.header('Access-Control-Allow-Origin', '*');
      res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
      
      if (req.method === 'OPTIONS') {
        res.sendStatus(200);
      } else {
        next();
      }
    });
  }

  private setupRoutes(): void {
    // Health check endpoint
    this.app.get('/health', (req: Request, res: Response) => {
      res.json({ status: 'healthy', timestamp: new Date().toISOString() });
    });

    // Enhanced Schema endpoints (with dynamic table creation)
    this.app.post('/schemas', 
      this.requestValidator.validateCreateSchema.bind(this.requestValidator),
      (req: Request, res: Response) => {
        // Check if dynamic table creation is requested
        if (req.query.createTable === 'true') {
          return this.enhancedController.createSchemaWithTable(req, res);
        } else {
          return this.schemaController.createSchema(req, res, () => {});
        }
      }
    );

    // Get all schemas endpoint (must come before :name routes)
    this.app.get('/schemas', 
      this.schemaController.getAllSchemas.bind(this.schemaController)
    );

    // Legacy schema endpoints by ID (for backward compatibility)
    this.app.get('/schemas/id/:id', 
      this.requestValidator.validateSchemaId.bind(this.requestValidator),
      this.schemaController.getSchema.bind(this.schemaController)
    );

    this.app.put('/schemas/id/:id',
      this.requestValidator.validateSchemaId.bind(this.requestValidator),
      this.requestValidator.validateUpdateSchema.bind(this.requestValidator),
      this.schemaController.updateSchema.bind(this.schemaController)
    );

    this.app.delete('/schemas/id/:id',
      this.requestValidator.validateSchemaId.bind(this.requestValidator),
      this.schemaController.deleteSchema.bind(this.schemaController)
    );

    // Schema CRUD operations by name (enhanced endpoints) - NO UUID validation
    this.app.get('/schemas/name/:name', 
      this.enhancedController.getSchema.bind(this.enhancedController)
    );

    this.app.put('/schemas/name/:name',
      this.enhancedController.updateSchema.bind(this.enhancedController)
    );

    this.app.delete('/schemas/name/:name',
      this.enhancedController.deleteSchema.bind(this.enhancedController)
    );

    // Dynamic table management endpoints
    this.app.get('/schemas/name/:name/table/status',
      this.enhancedController.getTableStatus.bind(this.enhancedController)
    );

    // Data CRUD operations for schema tables
    this.app.post('/schemas/name/:name/data',
      this.enhancedController.insertSchemaData.bind(this.enhancedController)
    );

    this.app.get('/schemas/name/:name/data',
      this.enhancedController.querySchemaData.bind(this.enhancedController)
    );

    this.app.get('/schemas/name/:name/data/:id',
      this.enhancedController.getSchemaDataById.bind(this.enhancedController)
    );

    this.app.put('/schemas/name/:name/data/:id',
      this.enhancedController.updateSchemaData.bind(this.enhancedController)
    );

    this.app.delete('/schemas/name/:name/data/:id',
      this.enhancedController.deleteSchemaData.bind(this.enhancedController)
    );
  }

  private setupErrorHandling(): void {
    // 404 handler for unknown routes with enhanced logging
    this.app.use('*', (req: Request, res: Response) => {
      const errorId = this.generateErrorId();
      const timestamp = new Date().toISOString();
      
      // Log 404 attempts for monitoring
      this.logInfo('Route not found', {
        errorId,
        timestamp,
        method: req.method,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
        ip: req.ip
      });
      
      const errorResponse: ErrorResponse = {
        error: 'Not Found',
        message: `Route ${req.method} ${req.originalUrl} not found`,
        details: {
          errorId,
          timestamp,
          availableRoutes: [
            'GET /health',
            'POST /schemas',
            'GET /schemas',
            'GET /schemas/:id',
            'PUT /schemas/:id',
            'DELETE /schemas/:id'
          ]
        }
      };
      res.status(404).json(errorResponse);
    });

    // Global error handler with comprehensive error categorization and monitoring
    this.app.use((error: any, req: Request, res: Response, next: NextFunction) => {
      const errorId = error.errorId || this.generateErrorId();
      const timestamp = error.timestamp || new Date().toISOString();
      
      // Enhanced error logging with full context
      this.logError('Unhandled error in global handler', error, {
        errorId,
        timestamp,
        method: req.method,
        url: req.originalUrl,
        userAgent: req.get('User-Agent'),
        ip: req.ip,
        body: req.body ? Object.keys(req.body) : undefined,
        params: req.params,
        query: req.query
      });

      // Check if response was already sent
      if (res.headersSent) {
        this.logError('Cannot send error response - headers already sent', error, {
          errorId,
          timestamp
        });
        return;
      }

      // Categorize and handle different types of unhandled errors
      let statusCode = 500;
      let errorType = 'Internal Server Error';
      let message = 'An unexpected error occurred';
      let details: any = {
        errorId,
        timestamp
      };

      // Syntax errors (malformed JSON, etc.)
      if (error instanceof SyntaxError && error.message.includes('JSON')) {
        statusCode = 400;
        errorType = 'Bad Request';
        message = 'Invalid JSON in request body';
        details.syntaxError = true;
      }
      // Request entity too large
      else if (error.code === 'LIMIT_FILE_SIZE' || error.type === 'entity.too.large') {
        statusCode = 413;
        errorType = 'Payload Too Large';
        message = 'Request entity too large';
        details.maxSize = '10MB';
      }
      // Unsupported media type
      else if (error.type === 'charset.unsupported') {
        statusCode = 415;
        errorType = 'Unsupported Media Type';
        message = 'Unsupported character encoding';
      }
      // Add development details if in development mode
      else if (process.env.NODE_ENV === 'development') {
        details.stack = error.stack;
        details.originalError = error.message;
      }

      const errorResponse: ErrorResponse = {
        error: errorType,
        message,
        details
      };
      
      res.status(statusCode).json(errorResponse);
    });
  }

  /**
   * Generate unique error ID for tracking
   */
  private generateErrorId(): string {
    return `srv_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Enhanced logging with structured data
   */
  private logInfo(message: string, data?: any): void {
    console.log(JSON.stringify({
      level: 'info',
      message,
      component: 'Server',
      ...data
    }));
  }

  /**
   * Enhanced error logging with structured data
   */
  private logError(message: string, error: any, data?: any): void {
    console.error(JSON.stringify({
      level: 'error',
      message,
      component: 'Server',
      error: {
        name: error.name,
        message: error.message,
        code: error.code,
        type: error.type,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      ...data
    }));
  }

  public getApp(): Application {
    return this.app;
  }

  public start(port: number = 3000): void {
    this.app.listen(port, () => {
      console.log(`Dynamic Data Schema Management API server running on port ${port}`);
    });
  }
}

// Export for testing
export default Server;
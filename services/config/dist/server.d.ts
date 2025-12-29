import { Application } from 'express';
export declare class Server {
    private app;
    private schemaController;
    private enhancedController;
    private requestValidator;
    private responseFormatter;
    constructor();
    private setupMiddleware;
    private setupRoutes;
    private setupErrorHandling;
    /**
     * Generate unique error ID for tracking
     */
    private generateErrorId;
    /**
     * Enhanced logging with structured data
     */
    private logInfo;
    /**
     * Enhanced error logging with structured data
     */
    private logError;
    getApp(): Application;
    start(port?: number): void;
}
export default Server;
//# sourceMappingURL=server.d.ts.map
import { Request, Response } from 'express';
export declare class SimpleEnhancedController {
    private dynamicTableService;
    constructor();
    /**
     * Insert data into schema table
     * POST /schemas/:name/data
     */
    insertSchemaData(req: Request, res: Response): Promise<void>;
    /**
     * Query data from schema table
     * GET /schemas/:name/data
     */
    querySchemaData(req: Request, res: Response): Promise<void>;
    /**
     * Check if schema has associated table
     * GET /schemas/:name/table/status
     */
    getTableStatus(req: Request, res: Response): Promise<void>;
    /**
     * Create schema with table
     * POST /schemas?createTable=true
     */
    createSchemaWithTable(req: Request, res: Response): Promise<void>;
    /**
     * Generate sample data based on schema definition
     */
    private generateSampleData;
    /**
     * Generate sample values based on property type
     */
    private generateSampleValue;
}
//# sourceMappingURL=SimpleEnhancedController.d.ts.map
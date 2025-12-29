import { Request, Response } from 'express';
import { EnhancedSchemaService } from '../../services/EnhancedSchemaService';
export declare class EnhancedSchemaController {
    private enhancedSchemaService;
    constructor(enhancedSchemaService: EnhancedSchemaService);
    /**
     * Create schema with optional table creation
     * POST /schemas?createTable=true&insertSampleData=true
     */
    createSchemaWithTable(req: Request, res: Response): Promise<void>;
    /**
     * Insert data into schema table
     * POST /schemas/:name/data
     */
    insertSchemaData(req: Request, res: Response): Promise<void>;
    /**
     * Query data from schema table
     * GET /schemas/:name/data?field=value
     */
    querySchemaData(req: Request, res: Response): Promise<void>;
    /**
     * Check if schema has associated table
     * GET /schemas/:name/table/status
     */
    getTableStatus(req: Request, res: Response): Promise<void>;
    /**
     * Create table for existing schema
     * POST /schemas/:id/table
     */
    createTableForSchema(req: Request, res: Response): Promise<void>;
    /**
     * Drop table for schema (dangerous!)
     * DELETE /schemas/:name/table
     */
    dropSchemaTable(req: Request, res: Response): Promise<void>;
}
//# sourceMappingURL=EnhancedSchemaController.d.ts.map
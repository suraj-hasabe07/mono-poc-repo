import { SchemaResponse } from '../../models/ApiModels';
export interface SuccessResponse<T = any> {
    success: true;
    data: T;
    timestamp: string;
}
export interface PaginatedResponse<T = any> extends SuccessResponse<T[]> {
    pagination?: {
        total: number;
        page: number;
        limit: number;
        totalPages: number;
    };
}
export declare class ResponseFormatter {
    /**
     * Format a successful response with consistent structure
     */
    formatSuccessResponse<T>(data: T): SuccessResponse<T>;
    /**
     * Format a paginated response (for future use)
     */
    formatPaginatedResponse<T>(data: T[], total: number, page?: number, limit?: number): PaginatedResponse<T>;
    /**
     * Format schema response with proper date formatting
     */
    formatSchemaResponse(schema: any): SchemaResponse;
    /**
     * Format multiple schema responses
     */
    formatSchemaListResponse(schemas: any[]): SchemaResponse[];
}
//# sourceMappingURL=ResponseFormatter.d.ts.map
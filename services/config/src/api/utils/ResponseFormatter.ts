// Response formatting utilities for consistent API responses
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

export class ResponseFormatter {
  
  /**
   * Format a successful response with consistent structure
   */
  formatSuccessResponse<T>(data: T): SuccessResponse<T> {
    return {
      success: true,
      data,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Format a paginated response (for future use)
   */
  formatPaginatedResponse<T>(
    data: T[], 
    total: number, 
    page: number = 1, 
    limit: number = 10
  ): PaginatedResponse<T> {
    const totalPages = Math.ceil(total / limit);
    
    return {
      success: true,
      data,
      timestamp: new Date().toISOString(),
      pagination: {
        total,
        page,
        limit,
        totalPages
      }
    };
  }

  /**
   * Format schema response with proper date formatting
   */
  formatSchemaResponse(schema: any): SchemaResponse {
    return {
      id: schema.id,
      name: schema.name,
      version: schema.version,
      schema_definition: schema.schema_definition,
      created_at: schema.created_at instanceof Date 
        ? schema.created_at.toISOString() 
        : schema.created_at,
      updated_at: schema.updated_at instanceof Date 
        ? schema.updated_at.toISOString() 
        : schema.updated_at,
      metadata: schema.metadata
    };
  }

  /**
   * Format multiple schema responses
   */
  formatSchemaListResponse(schemas: any[]): SchemaResponse[] {
    return schemas.map(schema => this.formatSchemaResponse(schema));
  }
}
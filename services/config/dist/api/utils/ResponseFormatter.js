"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseFormatter = void 0;
class ResponseFormatter {
    /**
     * Format a successful response with consistent structure
     */
    formatSuccessResponse(data) {
        return {
            success: true,
            data,
            timestamp: new Date().toISOString()
        };
    }
    /**
     * Format a paginated response (for future use)
     */
    formatPaginatedResponse(data, total, page = 1, limit = 10) {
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
    formatSchemaResponse(schema) {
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
    formatSchemaListResponse(schemas) {
        return schemas.map(schema => this.formatSchemaResponse(schema));
    }
}
exports.ResponseFormatter = ResponseFormatter;
//# sourceMappingURL=ResponseFormatter.js.map
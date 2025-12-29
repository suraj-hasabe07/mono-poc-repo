export interface CreateSchemaRequest {
    name: string;
    version: string;
    schema_definition: object;
    metadata?: object;
}
export interface SchemaResponse {
    id: string;
    name: string;
    version: string;
    schema_definition: object;
    created_at: string;
    updated_at: string;
    metadata?: object;
}
export interface ErrorResponse {
    error: string;
    message: string;
    details?: any;
}
//# sourceMappingURL=ApiModels.d.ts.map
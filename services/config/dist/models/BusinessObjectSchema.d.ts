export interface BusinessObjectSchema {
    id: string;
    name: string;
    version: string;
    schema_definition: object;
    created_at: Date;
    updated_at: Date;
    metadata?: {
        description?: string;
        tags?: string[];
        author?: string;
    };
}
//# sourceMappingURL=BusinessObjectSchema.d.ts.map
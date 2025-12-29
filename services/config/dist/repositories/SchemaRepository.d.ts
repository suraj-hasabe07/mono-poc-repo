import { BusinessObjectSchema } from '../models/BusinessObjectSchema';
import { DatabaseConnection } from '../database/DatabaseConnection';
export interface ISchemaRepository {
    create(schema: Omit<BusinessObjectSchema, 'id' | 'created_at' | 'updated_at'>): Promise<BusinessObjectSchema>;
    findById(id: string): Promise<BusinessObjectSchema | null>;
    update(id: string, schema: Partial<BusinessObjectSchema>): Promise<BusinessObjectSchema | null>;
    delete(id: string): Promise<boolean>;
    findAll(): Promise<BusinessObjectSchema[]>;
    findByNameAndVersion(name: string, version: string): Promise<BusinessObjectSchema | null>;
}
export declare class SchemaRepository implements ISchemaRepository {
    private db;
    constructor(db?: DatabaseConnection);
    create(schema: Omit<BusinessObjectSchema, 'id' | 'created_at' | 'updated_at'>): Promise<BusinessObjectSchema>;
    findById(id: string): Promise<BusinessObjectSchema | null>;
    update(id: string, schema: Partial<BusinessObjectSchema>): Promise<BusinessObjectSchema | null>;
    delete(id: string): Promise<boolean>;
    findAll(): Promise<BusinessObjectSchema[]>;
    findByNameAndVersion(name: string, version: string): Promise<BusinessObjectSchema | null>;
    private mapRowToSchema;
}
export declare class SchemaRepositoryError extends Error {
    originalError?: any | undefined;
    constructor(message: string, originalError?: any | undefined);
}
//# sourceMappingURL=SchemaRepository.d.ts.map
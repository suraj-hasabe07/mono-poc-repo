import { BusinessObjectSchema } from '../models/BusinessObjectSchema';
export interface ConfigSpec {
    entities: {
        [entityName: string]: {
            properties: {
                [propertyName: string]: {
                    type: string;
                    format?: string;
                    generated?: boolean;
                    required?: boolean;
                    flexible?: boolean;
                    optional?: boolean;
                    description?: string;
                };
            };
            operations: string[];
            storage: {
                type: string;
                table: string;
                jsonb_columns?: string[];
            };
        };
    };
}
export interface CRUDOperations<T> {
    create: (entity: Omit<T, 'id' | 'created_at' | 'updated_at'>) => Promise<T>;
    read: (id: string) => Promise<T | null>;
    update: (id: string, entity: Partial<T>) => Promise<T | null>;
    delete: (id: string) => Promise<boolean>;
}
export declare class ConfigProcessor {
    private configSpec;
    loadConfig(configPath: string): void;
    generateCRUDOperations(entityName: string): CRUDOperations<BusinessObjectSchema> | null;
    validateSchemaDefinitionFlexibility(entityName: string): boolean;
    getEntityConfig(entityName: string): {
        properties: {
            [propertyName: string]: {
                type: string;
                format?: string;
                generated?: boolean;
                required?: boolean;
                flexible?: boolean;
                optional?: boolean;
                description?: string;
            };
        };
        operations: string[];
        storage: {
            type: string;
            table: string;
            jsonb_columns?: string[];
        };
    } | null;
}
//# sourceMappingURL=ConfigProcessor.d.ts.map
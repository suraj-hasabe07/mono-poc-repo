import * as yaml from 'js-yaml';
import * as fs from 'fs';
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

export class ConfigProcessor {
  private configSpec: ConfigSpec | null = null;

  loadConfig(configPath: string): void {
    try {
      const configContent = fs.readFileSync(configPath, 'utf8');
      this.configSpec = yaml.load(configContent) as ConfigSpec;
    } catch (error) {
      throw new Error(`Failed to load config from ${configPath}: ${error}`);
    }
  }

  generateCRUDOperations(entityName: string): CRUDOperations<BusinessObjectSchema> | null {
    if (!this.configSpec) {
      throw new Error('Config not loaded. Call loadConfig() first.');
    }

    const entityConfig = this.configSpec.entities[entityName];
    if (!entityConfig) {
      return null;
    }

    // Verify that all required CRUD operations are defined
    const requiredOperations = ['create', 'read', 'update', 'delete'];
    const hasAllOperations = requiredOperations.every(op => 
      entityConfig.operations.includes(op)
    );

    if (!hasAllOperations) {
      throw new Error(`Entity ${entityName} does not define all required CRUD operations`);
    }

    // Verify schema_definition is flexible
    const schemaDefProperty = entityConfig.properties.schema_definition;
    if (!schemaDefProperty || !schemaDefProperty.flexible) {
      throw new Error(`Entity ${entityName} schema_definition must be flexible`);
    }

    // Generate CRUD operations interface
    return {
      create: async (entity: Omit<BusinessObjectSchema, 'id' | 'created_at' | 'updated_at'>): Promise<BusinessObjectSchema> => {
        // This is a mock implementation for testing
        const now = new Date();
        return {
          id: 'generated-uuid',
          ...entity,
          created_at: now,
          updated_at: now
        };
      },
      read: async (id: string): Promise<BusinessObjectSchema | null> => {
        // Mock implementation
        return null;
      },
      update: async (id: string, entity: Partial<BusinessObjectSchema>): Promise<BusinessObjectSchema | null> => {
        // Mock implementation
        return null;
      },
      delete: async (id: string): Promise<boolean> => {
        // Mock implementation
        return true;
      }
    };
  }

  validateSchemaDefinitionFlexibility(entityName: string): boolean {
    if (!this.configSpec) {
      return false;
    }

    const entityConfig = this.configSpec.entities[entityName];
    if (!entityConfig) {
      return false;
    }

    const schemaDefProperty = entityConfig.properties.schema_definition;
    return schemaDefProperty?.type === 'object' && schemaDefProperty?.flexible === true;
  }

  getEntityConfig(entityName: string) {
    if (!this.configSpec) {
      return null;
    }
    return this.configSpec.entities[entityName];
  }
}
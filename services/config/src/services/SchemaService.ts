// Schema service for business logic layer
import { BusinessObjectSchema } from '../models/BusinessObjectSchema';
import { ISchemaRepository, SchemaRepository, SchemaRepositoryError } from '../repositories/SchemaRepository';
import { ConfigProcessor } from '../config/ConfigProcessor';

export interface CreateSchemaRequest {
  name: string;
  version: string;
  schema_definition: object;
  metadata?: {
    description?: string;
    tags?: string[];
    author?: string;
  };
}

export interface SchemaValidationResult {
  isValid: boolean;
  errors: string[];
}

export class SchemaValidationError extends Error {
  constructor(message: string, public errors: string[]) {
    super(message);
    this.name = 'SchemaValidationError';
  }
}

export class IntegrityCheckError extends Error {
  constructor(message: string, public originalError?: any) {
    super(message);
    this.name = 'IntegrityCheckError';
  }
}

export class SchemaService {
  private repository: ISchemaRepository;
  private configProcessor: ConfigProcessor;

  constructor(repository?: ISchemaRepository, configProcessor?: ConfigProcessor) {
    this.repository = repository || new SchemaRepository();
    this.configProcessor = configProcessor || new ConfigProcessor();
    
    // Load configuration for interface consistency validation
    try {
      this.configProcessor.loadConfig('config-spec.yaml');
    } catch (error) {
      console.warn('Warning: Could not load config-spec.yaml for interface validation');
    }
  }

  /**
   * Create a new schema with validation and integrity checks
   */
  async createSchema(request: CreateSchemaRequest): Promise<BusinessObjectSchema> {
    // Validate the incoming request
    const validationResult = this.validateSchemaRequest(request);
    if (!validationResult.isValid) {
      throw new SchemaValidationError('Schema validation failed', validationResult.errors);
    }

    // Check for duplicate name/version combination
    const existing = await this.repository.findByNameAndVersion(request.name, request.version);
    if (existing) {
      throw new SchemaValidationError('Schema validation failed', [
        `Schema with name '${request.name}' and version '${request.version}' already exists`
      ]);
    }

    // Validate interface consistency
    this.validateInterfaceConsistency(request);

    // Perform integrity check on schema definition
    this.performIntegrityCheck(request.schema_definition);

    try {
      const created = await this.repository.create(request);
      
      // Verify the created schema matches what we intended to store
      await this.verifyStorageIntegrity(created, request);
      
      return created;
    } catch (error) {
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to create schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Retrieve a schema by ID with integrity verification
   */
  async getSchemaById(id: string): Promise<BusinessObjectSchema | null> {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      throw new SchemaValidationError('Invalid schema ID', ['Schema ID must be a non-empty string']);
    }

    try {
      const schema = await this.repository.findById(id);
      
      if (schema) {
        // Perform integrity check on retrieved data
        this.performIntegrityCheck(schema.schema_definition);
      }
      
      return schema;
    } catch (error) {
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to retrieve schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Update an existing schema with validation
   */
  async updateSchema(id: string, updates: Partial<CreateSchemaRequest>): Promise<BusinessObjectSchema | null> {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      throw new SchemaValidationError('Invalid schema ID', ['Schema ID must be a non-empty string']);
    }

    // If updating schema_definition, validate it
    if (updates.schema_definition) {
      this.performIntegrityCheck(updates.schema_definition);
    }

    // If updating name/version, check for conflicts
    if (updates.name || updates.version) {
      const existing = await this.repository.findById(id);
      if (!existing) {
        return null;
      }

      const newName = updates.name || existing.name;
      const newVersion = updates.version || existing.version;
      
      const duplicate = await this.repository.findByNameAndVersion(newName, newVersion);
      if (duplicate && duplicate.id !== id) {
        throw new SchemaValidationError('Schema validation failed', [
          `Schema with name '${newName}' and version '${newVersion}' already exists`
        ]);
      }
    }

    try {
      const updated = await this.repository.update(id, updates);
      
      if (updated && updates.schema_definition) {
        // Verify the updated schema matches what we intended to store
        await this.verifyStorageIntegrity(updated, updates as CreateSchemaRequest);
      }
      
      return updated;
    } catch (error) {
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to update schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Delete a schema by ID
   */
  async deleteSchema(id: string): Promise<boolean> {
    if (!id || typeof id !== 'string' || id.trim() === '') {
      throw new SchemaValidationError('Invalid schema ID', ['Schema ID must be a non-empty string']);
    }

    try {
      return await this.repository.delete(id);
    } catch (error) {
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to delete schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Get schema by name
   */
  async getSchemaByName(name: string): Promise<BusinessObjectSchema | null> {
    if (!name || typeof name !== 'string' || name.trim() === '') {
      throw new SchemaValidationError('Invalid schema name', ['Schema name must be a non-empty string']);
    }

    try {
      const schemas = await this.repository.findAll();
      const schema = schemas.find(s => s.name === name);
      
      if (schema) {
        // Perform integrity check on retrieved schema
        this.performIntegrityCheck(schema.schema_definition);
      }
      
      return schema || null;
    } catch (error) {
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to retrieve schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Update schema by name
   */
  async updateSchemaByName(name: string, updates: Partial<CreateSchemaRequest>): Promise<BusinessObjectSchema | null> {
    if (!name || typeof name !== 'string' || name.trim() === '') {
      throw new SchemaValidationError('Invalid schema name', ['Schema name must be a non-empty string']);
    }

    try {
      // First find the schema by name to get its ID
      const existingSchema = await this.getSchemaByName(name);
      if (!existingSchema) {
        return null;
      }

      // Use the existing updateSchema method with the found ID
      return await this.updateSchema(existingSchema.id, updates);
    } catch (error) {
      if (error instanceof SchemaValidationError) {
        throw error;
      }
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to update schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Delete schema by name
   */
  async deleteSchemaByName(name: string): Promise<boolean> {
    if (!name || typeof name !== 'string' || name.trim() === '') {
      throw new SchemaValidationError('Invalid schema name', ['Schema name must be a non-empty string']);
    }

    try {
      // First find the schema by name to get its ID
      const existingSchema = await this.getSchemaByName(name);
      if (!existingSchema) {
        return false;
      }

      // Use the existing deleteSchema method with the found ID
      return await this.deleteSchema(existingSchema.id);
    } catch (error) {
      if (error instanceof SchemaValidationError) {
        throw error;
      }
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to delete schema', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Get all schemas
   */
  async getAllSchemas(): Promise<BusinessObjectSchema[]> {
    try {
      const schemas = await this.repository.findAll();
      
      // Perform integrity checks on all retrieved schemas
      for (const schema of schemas) {
        this.performIntegrityCheck(schema.schema_definition);
      }
      
      return schemas;
    } catch (error) {
      if (error instanceof SchemaRepositoryError) {
        throw new SchemaValidationError('Failed to retrieve schemas', [error.message]);
      }
      throw error;
    }
  }

  /**
   * Validate schema request format and structure
   */
  private validateSchemaRequest(request: CreateSchemaRequest): SchemaValidationResult {
    const errors: string[] = [];

    // Validate required fields
    if (!request.name || typeof request.name !== 'string' || request.name.trim() === '') {
      errors.push('Schema name is required and must be a non-empty string');
    }

    if (!request.version || typeof request.version !== 'string' || request.version.trim() === '') {
      errors.push('Schema version is required and must be a non-empty string');
    }

    if (!request.schema_definition || typeof request.schema_definition !== 'object') {
      errors.push('Schema definition is required and must be an object');
    }

    // Validate optional metadata
    if (request.metadata) {
      if (typeof request.metadata !== 'object') {
        errors.push('Metadata must be an object');
      } else {
        if (request.metadata.description && typeof request.metadata.description !== 'string') {
          errors.push('Metadata description must be a string');
        }
        if (request.metadata.tags && !Array.isArray(request.metadata.tags)) {
          errors.push('Metadata tags must be an array');
        }
        if (request.metadata.author && typeof request.metadata.author !== 'string') {
          errors.push('Metadata author must be a string');
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Validate that runtime behavior matches generated backend interfaces
   */
  private validateInterfaceConsistency(request: CreateSchemaRequest): void {
    try {
      // Check if the configuration supports flexible schema definitions
      const isFlexible = this.configProcessor.validateSchemaDefinitionFlexibility('BusinessObjectSchema');
      if (!isFlexible) {
        throw new IntegrityCheckError('Configuration does not support flexible schema definitions');
      }

      // Verify CRUD operations are properly defined
      const crudOps = this.configProcessor.generateCRUDOperations('BusinessObjectSchema');
      if (!crudOps) {
        throw new IntegrityCheckError('CRUD operations not properly configured for BusinessObjectSchema');
      }

      // Validate that the schema_definition can be treated as a flexible object
      if (typeof request.schema_definition !== 'object' || request.schema_definition === null) {
        throw new IntegrityCheckError('Schema definition must be a valid object for flexible storage');
      }

    } catch (error) {
      if (error instanceof IntegrityCheckError) {
        throw error;
      }
      // If config is not available, we'll skip interface consistency validation
      console.warn('Interface consistency validation skipped due to configuration issues');
    }
  }

  /**
   * Perform integrity checks on schema definition data
   */
  private performIntegrityCheck(schemaDefinition: object): void {
    try {
      // Verify the object can be serialized and deserialized without loss
      const serialized = JSON.stringify(schemaDefinition);
      const deserialized = JSON.parse(serialized);
      
      // Deep equality check to ensure no data loss
      if (!this.deepEqual(schemaDefinition, deserialized)) {
        throw new IntegrityCheckError('Schema definition fails round-trip serialization integrity check');
      }

      // Check for circular references that would break JSON serialization
      this.checkForCircularReferences(schemaDefinition);

    } catch (error) {
      if (error instanceof IntegrityCheckError) {
        throw error;
      }
      if (error instanceof TypeError && error.message.includes('circular')) {
        throw new IntegrityCheckError('Schema definition contains circular references');
      }
      throw new IntegrityCheckError('Schema definition integrity check failed', error);
    }
  }

  /**
   * Verify that stored data matches what was intended to be stored
   */
  private async verifyStorageIntegrity(stored: BusinessObjectSchema, original: CreateSchemaRequest): Promise<void> {
    // Verify basic fields match
    if (stored.name !== original.name) {
      throw new IntegrityCheckError(`Storage integrity check failed: name mismatch (stored: ${stored.name}, original: ${original.name})`);
    }

    if (stored.version !== original.version) {
      throw new IntegrityCheckError(`Storage integrity check failed: version mismatch (stored: ${stored.version}, original: ${original.version})`);
    }

    // Verify schema definition integrity
    if (!this.deepEqual(stored.schema_definition, original.schema_definition)) {
      throw new IntegrityCheckError('Storage integrity check failed: schema definition does not match original');
    }

    // Verify metadata if provided
    if (original.metadata && !this.deepEqual(stored.metadata, original.metadata)) {
      throw new IntegrityCheckError('Storage integrity check failed: metadata does not match original');
    }
  }

  /**
   * Deep equality check for objects
   */
  private deepEqual(obj1: any, obj2: any): boolean {
    if (obj1 === obj2) {
      return true;
    }

    if (obj1 == null || obj2 == null) {
      return obj1 === obj2;
    }

    if (typeof obj1 !== typeof obj2) {
      return false;
    }

    if (typeof obj1 !== 'object') {
      return obj1 === obj2;
    }

    if (Array.isArray(obj1) !== Array.isArray(obj2)) {
      return false;
    }

    const keys1 = Object.keys(obj1);
    const keys2 = Object.keys(obj2);

    if (keys1.length !== keys2.length) {
      return false;
    }

    for (const key of keys1) {
      if (!keys2.includes(key)) {
        return false;
      }
      if (!this.deepEqual(obj1[key], obj2[key])) {
        return false;
      }
    }

    return true;
  }

  /**
   * Check for circular references in an object
   */
  private checkForCircularReferences(obj: any, visited = new WeakSet()): void {
    if (obj && typeof obj === 'object') {
      if (visited.has(obj)) {
        throw new TypeError('Converting circular structure to JSON');
      }
      visited.add(obj);
      
      for (const key in obj) {
        if (obj.hasOwnProperty(key)) {
          this.checkForCircularReferences(obj[key], visited);
        }
      }
      
      visited.delete(obj);
    }
  }
}
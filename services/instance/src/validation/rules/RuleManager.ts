/**
 * Rule Manager
 * Manages validation rule lifecycle including CRUD operations, validation, and dependency management
 */

import { ValidationRule, RuleFilter, RuleValidationResult, ValidatorDefinition } from '../types';
import { IRuleRepository } from './RuleRepository';

/**
 * Schema definition for instance properties
 */
export interface Schema {
  properties: Record<string, SchemaProperty>;
}

export interface SchemaProperty {
  type: string;
  required?: boolean;
  properties?: Record<string, SchemaProperty>; // For nested objects
  items?: SchemaProperty; // For arrays
}

/**
 * Rule Manager interface
 */
/**
 * Input type for creating a new rule (severity is optional and defaults to 'error')
 */
export type CreateRuleInput = Omit<ValidationRule, 'id' | 'createdAt' | 'updatedAt' | 'severity'> & {
  severity?: 'error' | 'warning';
};

export interface IRuleManager {
  createRule(rule: CreateRuleInput): Promise<ValidationRule>;
  updateRule(id: string, updates: Partial<ValidationRule>): Promise<ValidationRule>;
  deleteRule(id: string): Promise<void>;
  getRule(id: string): Promise<ValidationRule | null>;
  listRules(filter?: RuleFilter): Promise<ValidationRule[]>;
  setRuleStatus(id: string, enabled: boolean): Promise<void>;
  validateRuleDefinition(rule: Partial<ValidationRule>): Promise<RuleValidationResult>;
  setSchema(schema: Schema): void;
}

/**
 * Implementation of Rule Manager
 */
export class RuleManager implements IRuleManager {
  private repository: IRuleRepository;
  private schema?: Schema;
  private cacheInvalidationCallback?: (ruleId?: string) => void;

  constructor(repository: IRuleRepository) {
    this.repository = repository;
  }

  /**
   * Sets a callback to invalidate caches when rules change
   */
  setCacheInvalidationCallback(callback: (ruleId?: string) => void): void {
    this.cacheInvalidationCallback = callback;
  }

  /**
   * Sets the schema for property validation
   */
  setSchema(schema: Schema): void {
    this.schema = schema;
  }

  /**
   * Creates a new validation rule
   */
  async createRule(rule: CreateRuleInput): Promise<ValidationRule> {
    // Validate rule definition before creating (with default severity applied for validation)
    const ruleForValidation: Omit<ValidationRule, 'id' | 'createdAt' | 'updatedAt'> = {
      ...rule,
      severity: rule.severity ?? 'error',
    };
    
    const validation = await this.validateRuleDefinition(ruleForValidation);
    if (!validation.valid) {
      throw new Error(`Invalid rule definition: ${validation.errors.join(', ')}`);
    }

    // Pass the rule to repository which will apply default severity
    const createdRule = await this.repository.create(rule);
    
    // Invalidate caches since a new rule was created
    this.cacheInvalidationCallback?.(createdRule.id);
    
    return createdRule;
  }

  /**
   * Updates an existing rule
   */
  async updateRule(id: string, updates: Partial<ValidationRule>): Promise<ValidationRule> {
    // Get existing rule to merge with updates
    const existingRule = await this.repository.findById(id);
    if (!existingRule) {
      throw new Error(`Rule with id ${id} not found`);
    }

    // Create merged rule for validation
    const mergedRule = { ...existingRule, ...updates };
    
    // Validate the merged rule
    const validation = await this.validateRuleDefinition(mergedRule);
    if (!validation.valid) {
      throw new Error(`Invalid rule definition: ${validation.errors.join(', ')}`);
    }

    const updatedRule = await this.repository.update(id, updates);
    
    // Invalidate caches since the rule was updated
    this.cacheInvalidationCallback?.(id);
    
    return updatedRule;
  }

  /**
   * Deletes a rule
   */
  async deleteRule(id: string): Promise<void> {
    await this.repository.delete(id);
    
    // Invalidate caches since the rule was deleted
    this.cacheInvalidationCallback?.(id);
  }

  /**
   * Gets a rule by ID
   */
  async getRule(id: string): Promise<ValidationRule | null> {
    return this.repository.findById(id);
  }

  /**
   * Lists all rules with optional filtering
   */
  async listRules(filter?: RuleFilter): Promise<ValidationRule[]> {
    return this.repository.findAll(filter);
  }

  /**
   * Enables or disables a rule
   */
  async setRuleStatus(id: string, enabled: boolean): Promise<void> {
    await this.repository.setStatus(id, enabled);
    
    // Invalidate caches since the rule status changed
    this.cacheInvalidationCallback?.(id);
  }

  /**
   * Validates rule definition for correctness
   */
  async validateRuleDefinition(rule: Partial<ValidationRule>): Promise<RuleValidationResult> {
    const errors: string[] = [];

    // Basic required fields validation
    if (!rule.name || rule.name.trim().length === 0) {
      errors.push('Rule name is required');
    }

    if (rule.priority !== undefined && (rule.priority < 0 || !Number.isInteger(rule.priority))) {
      errors.push('Priority must be a non-negative integer');
    }

    if (rule.severity && !['error', 'warning'].includes(rule.severity)) {
      errors.push('Severity must be either "error" or "warning"');
    }

    if (!rule.targetProperties || rule.targetProperties.length === 0) {
      errors.push('At least one target property is required');
    }

    // Validate target properties exist in schema
    if (rule.targetProperties && this.schema) {
      const schemaErrors = this.validateSchemaProperties(rule.targetProperties);
      errors.push(...schemaErrors);
    }

    // Validate validator definition
    if (rule.validator) {
      const validatorErrors = this.validateValidatorDefinition(rule.validator);
      errors.push(...validatorErrors);
    }

    // Check for circular dependencies
    if (rule.validator?.dependsOn) {
      const circularDependencyError = await this.checkCircularDependencies(rule as ValidationRule);
      if (circularDependencyError) {
        errors.push(circularDependencyError);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Validates that target properties exist in the schema
   */
  private validateSchemaProperties(targetProperties: string[]): string[] {
    if (!this.schema) {
      return []; // No schema validation if schema not set
    }

    const errors: string[] = [];
    
    for (const propertyPath of targetProperties) {
      if (!this.propertyExistsInSchema(propertyPath, this.schema)) {
        errors.push(`Property '${propertyPath}' does not exist in schema`);
      }
    }

    return errors;
  }

  /**
   * Checks if a property path exists in the schema
   */
  private propertyExistsInSchema(propertyPath: string, schema: Schema): boolean {
    const parts = propertyPath.split('.');
    let current: any = schema.properties;

    for (const part of parts) {
      // Handle array notation like "items[0]" or "items[]"
      const arrayMatch = part.match(/^([^[]+)(\[\d*\])?$/);
      if (arrayMatch) {
        const [, propertyName, arrayNotation] = arrayMatch;
        
        if (!current[propertyName]) {
          return false;
        }

        if (arrayNotation) {
          // This is an array access, check if the property is an array type
          const property = current[propertyName];
          if (!property.items) {
            return false; // Not an array type
          }
          current = property.items.properties || {};
        } else {
          current = current[propertyName].properties || {};
        }
      } else {
        if (!current[part]) {
          return false;
        }
        current = current[part].properties || {};
      }
    }

    return true;
  }

  /**
   * Validates validator definition
   */
  private validateValidatorDefinition(validator: ValidatorDefinition): string[] {
    const errors: string[] = [];

    if (!validator.type || !['built-in', 'custom'].includes(validator.type)) {
      errors.push('Validator type must be either "built-in" or "custom"');
    }

    if (validator.type === 'built-in') {
      if (!validator.name) {
        errors.push('Built-in validator must specify a name');
      }
      // Could add validation for known built-in validator names here
    }

    if (validator.type === 'custom') {
      if (!validator.expression) {
        errors.push('Custom validator must specify an expression');
      }
      // Could add expression syntax validation here
    }

    return errors;
  }

  /**
   * Checks for circular dependencies using depth-first search
   */
  private async checkCircularDependencies(rule: ValidationRule): Promise<string | null> {
    if (!rule.validator.dependsOn || rule.validator.dependsOn.length === 0) {
      return null;
    }

    // First check for self-referential dependencies
    const selfReferencingProperties = rule.validator.dependsOn.filter(dep => 
      rule.targetProperties.includes(dep)
    );
    if (selfReferencingProperties.length > 0) {
      return 'Circular dependency detected in rule dependencies';
    }

    // Get all existing rules to build dependency graph
    const allRules = await this.repository.findAll();
    const dependencyGraph = this.buildDependencyGraph(allRules, rule);

    // Perform DFS to detect cycles
    const visited = new Set<string>();
    const recursionStack = new Set<string>();

    const hasCycle = (ruleId: string): boolean => {
      if (recursionStack.has(ruleId)) {
        return true; // Found a cycle
      }

      if (visited.has(ruleId)) {
        return false; // Already processed
      }

      visited.add(ruleId);
      recursionStack.add(ruleId);

      const dependencies = dependencyGraph.get(ruleId) || [];
      for (const depId of dependencies) {
        if (hasCycle(depId)) {
          return true;
        }
      }

      recursionStack.delete(ruleId);
      return false;
    };

    // Check for cycles starting from the new rule
    if (hasCycle(rule.id || 'new-rule')) {
      return 'Circular dependency detected in rule dependencies';
    }

    return null;
  }

  /**
   * Builds a dependency graph from rules
   */
  private buildDependencyGraph(existingRules: ValidationRule[], newRule: ValidationRule): Map<string, string[]> {
    const graph = new Map<string, string[]>();

    // Add existing rules to graph
    for (const rule of existingRules) {
      const dependencies: string[] = [];
      
      if (rule.validator.dependsOn) {
        // Find rules that target the properties this rule depends on
        for (const depProperty of rule.validator.dependsOn) {
          const dependentRules = existingRules.filter(r => 
            r.id !== rule.id && r.targetProperties.includes(depProperty)
          );
          dependencies.push(...dependentRules.map(r => r.id));
        }
      }
      
      graph.set(rule.id, dependencies);
    }

    // Add new rule to graph
    const newRuleDependencies: string[] = [];
    if (newRule.validator.dependsOn) {
      for (const depProperty of newRule.validator.dependsOn) {
        const dependentRules = existingRules.filter(r => 
          r.targetProperties.includes(depProperty)
        );
        newRuleDependencies.push(...dependentRules.map(r => r.id));
      }
    }
    graph.set(newRule.id || 'new-rule', newRuleDependencies);

    return graph;
  }
}
/**
 * Rule Repository
 * Handles persistence and retrieval of validation rules
 */

import { ValidationRule, RuleFilter } from '../types';

/**
 * Storage model for validation rules in the database
 */
export interface RuleStorageModel {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
  priority: number;
  severity: 'error' | 'warning';
  target_properties: string[];
  conditions: object | null;
  validator: object;
  error_message: string | null;
  metadata: object | null;
  created_at: Date;
  updated_at: Date;
  version: number;
}

/**
 * Audit log entry for rule changes
 */
export interface RuleAuditLog {
  id: string;
  ruleId: string;
  action: 'create' | 'update' | 'delete' | 'enable' | 'disable';
  changes: object;
  timestamp: Date;
  userId?: string;
}

/**
 * Input type for creating a new rule (severity is optional and defaults to 'error')
 */
export type CreateRuleRepositoryInput = Omit<ValidationRule, 'id' | 'createdAt' | 'updatedAt' | 'severity'> & {
  severity?: 'error' | 'warning';
};

/**
 * Repository interface for validation rules
 */
export interface IRuleRepository {
  create(rule: CreateRuleRepositoryInput): Promise<ValidationRule>;
  update(id: string, updates: Partial<ValidationRule>): Promise<ValidationRule>;
  delete(id: string): Promise<void>;
  findById(id: string): Promise<ValidationRule | null>;
  findAll(filter?: RuleFilter): Promise<ValidationRule[]>;
  setStatus(id: string, enabled: boolean): Promise<void>;
  getAuditLog(ruleId: string): Promise<RuleAuditLog[]>;
}

/**
 * In-memory implementation of RuleRepository
 * This can be replaced with a database-backed implementation
 */
export class InMemoryRuleRepository implements IRuleRepository {
  private rules: Map<string, RuleStorageModel> = new Map();
  private auditLogs: RuleAuditLog[] = [];
  private versionCounter: Map<string, number> = new Map();

  /**
   * Converts storage model to domain model
   */
  private toDomainModel(storage: RuleStorageModel): ValidationRule {
    return {
      id: storage.id,
      name: storage.name,
      description: storage.description ?? undefined,
      enabled: storage.enabled,
      priority: storage.priority,
      severity: storage.severity,
      targetProperties: storage.target_properties,
      conditions: storage.conditions as any,
      validator: storage.validator as any,
      errorMessage: storage.error_message ?? undefined,
      metadata: storage.metadata as any,
      createdAt: storage.created_at,
      updatedAt: storage.updated_at,
    };
  }

  /**
   * Converts domain model to storage model
   */
  private toStorageModel(rule: ValidationRule, version: number): RuleStorageModel {
    return {
      id: rule.id,
      name: rule.name,
      description: rule.description ?? null,
      enabled: rule.enabled,
      priority: rule.priority,
      severity: rule.severity,
      target_properties: rule.targetProperties,
      conditions: rule.conditions ?? null,
      validator: rule.validator,
      error_message: rule.errorMessage ?? null,
      metadata: rule.metadata ?? null,
      created_at: rule.createdAt,
      updated_at: rule.updatedAt,
      version,
    };
  }

  /**
   * Generates a unique ID for a rule
   */
  private generateId(): string {
    return `rule_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Logs an audit entry
   */
  private logAudit(
    ruleId: string,
    action: RuleAuditLog['action'],
    changes: object,
    userId?: string
  ): void {
    this.auditLogs.push({
      id: `audit_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      ruleId,
      action,
      changes,
      timestamp: new Date(),
      userId,
    });
  }

  async create(rule: CreateRuleRepositoryInput): Promise<ValidationRule> {
    const id = this.generateId();
    const now = new Date();
    
    // Apply default severity if not specified
    const newRule: ValidationRule = {
      ...rule,
      severity: rule.severity ?? 'error', // Default to 'error' if not specified
      id,
      createdAt: now,
      updatedAt: now,
    };

    const storageModel = this.toStorageModel(newRule, 1);
    this.rules.set(id, storageModel);
    this.versionCounter.set(id, 1);
    
    this.logAudit(id, 'create', newRule);
    
    return newRule;
  }

  async update(id: string, updates: Partial<ValidationRule>): Promise<ValidationRule> {
    const existing = this.rules.get(id);
    if (!existing) {
      throw new Error(`Rule with id ${id} not found`);
    }

    const currentVersion = this.versionCounter.get(id) ?? 1;
    const newVersion = currentVersion + 1;

    const existingRule = this.toDomainModel(existing);
    const updatedRule: ValidationRule = {
      ...existingRule,
      ...updates,
      id, // Preserve ID
      createdAt: existingRule.createdAt, // Preserve creation date
      updatedAt: new Date(),
    };

    const storageModel = this.toStorageModel(updatedRule, newVersion);
    this.rules.set(id, storageModel);
    this.versionCounter.set(id, newVersion);
    
    this.logAudit(id, 'update', updates);
    
    return updatedRule;
  }

  async delete(id: string): Promise<void> {
    const existing = this.rules.get(id);
    if (!existing) {
      throw new Error(`Rule with id ${id} not found`);
    }

    this.rules.delete(id);
    this.versionCounter.delete(id);
    
    this.logAudit(id, 'delete', { id });
  }

  async findById(id: string): Promise<ValidationRule | null> {
    const storage = this.rules.get(id);
    return storage ? this.toDomainModel(storage) : null;
  }

  async findAll(filter?: RuleFilter): Promise<ValidationRule[]> {
    let rules = Array.from(this.rules.values()).map(storage => this.toDomainModel(storage));

    if (filter) {
      if (filter.enabled !== undefined) {
        rules = rules.filter(rule => rule.enabled === filter.enabled);
      }
      if (filter.severity !== undefined) {
        rules = rules.filter(rule => rule.severity === filter.severity);
      }
      if (filter.targetProperty !== undefined) {
        rules = rules.filter(rule => 
          rule.targetProperties.includes(filter.targetProperty!)
        );
      }
    }

    return rules;
  }

  async setStatus(id: string, enabled: boolean): Promise<void> {
    const existing = this.rules.get(id);
    if (!existing) {
      throw new Error(`Rule with id ${id} not found`);
    }

    existing.enabled = enabled;
    existing.updated_at = new Date();
    
    this.logAudit(id, enabled ? 'enable' : 'disable', { enabled });
  }

  async getAuditLog(ruleId: string): Promise<RuleAuditLog[]> {
    return this.auditLogs.filter(log => log.ruleId === ruleId);
  }

  /**
   * Clear all rules (for testing)
   */
  async clear(): Promise<void> {
    this.rules.clear();
    this.auditLogs = [];
    this.versionCounter.clear();
  }
}

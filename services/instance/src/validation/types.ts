/**
 * Core type definitions for the validation system
 */

export interface ValidationRule {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  priority: number;
  severity: 'error' | 'warning';
  targetProperties: string[];
  conditions?: ValidationCondition;
  validator: ValidatorDefinition;
  errorMessage?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ValidationCondition {
  type: 'expression' | 'operation' | 'state';
  expression?: string;
  operations?: ('create' | 'update' | 'delete' | 'state_transition')[];
  states?: string[];
}

export interface ValidatorDefinition {
  type: 'built-in' | 'custom';
  name?: string; // For built-in validators
  expression?: string; // For custom validators
  params?: Record<string, unknown>;
  dependsOn?: string[]; // Properties this validator depends on (for dependency ordering)
  allowNull?: boolean; // Whether null/undefined values are allowed
}

export interface ValidationContext {
  operation: 'create' | 'update' | 'delete' | 'state_transition';
  instance: Record<string, unknown>;
  originalInstance?: Record<string, unknown>; // For updates
  modifiedProperties?: string[]; // For updates
  currentState?: string;
  targetState?: string;
  metadata?: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
  executedRules: string[]; // Rule IDs
}

export interface ValidationError {
  ruleId: string;
  ruleName: string;
  propertyPath: string;
  message: string;
  code: string;
  severity: 'error';
}

export interface ValidationWarning {
  ruleId: string;
  ruleName: string;
  propertyPath: string;
  message: string;
  code: string;
  severity: 'warning';
}

export interface PropertyValidationResult {
  valid: boolean;
  errors: ValidationError[];
}

export interface RuleFilter {
  enabled?: boolean;
  severity?: 'error' | 'warning';
  targetProperty?: string;
}

export interface RuleValidationResult {
  valid: boolean;
  errors: string[];
}

export interface ValidatorResult {
  valid: boolean;
  message?: string;
  code?: string;
}

export interface ExpressionContext {
  instance: Record<string, unknown>;
  originalInstance?: Record<string, unknown>;
  operation: string;
  state?: string;
  targetState?: string;
  utils: ExpressionUtils;
}

export interface ExpressionUtils {
  isEmpty(value: unknown): boolean;
  isEmail(value: string): boolean;
  isUrl(value: string): boolean;
  matches(value: string, pattern: RegExp): boolean;
  inRange(value: number, min: number, max: number): boolean;
}

export interface SyntaxValidationResult {
  valid: boolean;
  errors: string[];
}

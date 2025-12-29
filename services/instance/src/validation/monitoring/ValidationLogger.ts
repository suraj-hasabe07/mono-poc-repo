/**
 * ValidationLogger
 * Provides comprehensive logging and monitoring for validation operations
 */

import { ValidationContext, ValidationResult, ValidationRule } from '../types';

/**
 * Log levels for validation events
 */
export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error'
}

/**
 * Validation execution metrics
 */
export interface ValidationExecutionMetrics {
  executionId: string;
  timestamp: Date;
  operation: string;
  duration: number; // milliseconds
  rulesExecuted: number;
  rulesSucceeded: number;
  rulesFailed: number;
  success: boolean;
  errorCount: number;
  warningCount: number;
  instanceId?: string;
  contextMetadata?: Record<string, unknown>;
}

/**
 * Rule execution metrics
 */
export interface RuleExecutionMetrics {
  ruleId: string;
  ruleName: string;
  executionId: string;
  timestamp: Date;
  duration: number; // milliseconds
  success: boolean;
  errorMessage?: string;
  propertyPath?: string;
  operation: string;
}

/**
 * Expression evaluation metrics
 */
export interface ExpressionEvaluationMetrics {
  executionId: string;
  ruleId: string;
  expression: string;
  timestamp: Date;
  duration: number; // milliseconds
  success: boolean;
  errorMessage?: string;
  operation: string;
}

/**
 * Aggregated statistics
 */
export interface ValidationStatistics {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  averageExecutionTime: number;
  totalRulesExecuted: number;
  ruleExecutionFrequency: Map<string, number>;
  expressionEvaluationErrors: number;
  lastUpdated: Date;
}

/**
 * Logger configuration
 */
export interface LoggerConfig {
  /**
   * Minimum log level to output
   * @default LogLevel.INFO
   */
  logLevel?: LogLevel;

  /**
   * Enable console output
   * @default true
   */
  enableConsoleOutput?: boolean;

  /**
   * Enable metrics collection
   * @default true
   */
  enableMetrics?: boolean;

  /**
   * Maximum number of execution metrics to keep in memory
   * @default 10000
   */
  maxExecutionMetrics?: number;

  /**
   * Maximum number of rule execution metrics to keep in memory
   * @default 50000
   */
  maxRuleMetrics?: number;

  /**
   * Maximum number of expression evaluation metrics to keep in memory
   * @default 50000
   */
  maxExpressionMetrics?: number;

  /**
   * Custom log output function
   */
  customLogger?: (level: LogLevel, message: string, metadata?: Record<string, unknown>) => void;
}

/**
 * ValidationLogger provides comprehensive logging and monitoring capabilities
 * for the validation system
 */
export class ValidationLogger {
  private config: Required<LoggerConfig>;
  private executionMetrics: ValidationExecutionMetrics[] = [];
  private ruleMetrics: RuleExecutionMetrics[] = [];
  private expressionMetrics: ExpressionEvaluationMetrics[] = [];
  private ruleExecutionCount: Map<string, number> = new Map();

  constructor(config: LoggerConfig = {}) {
    this.config = {
      logLevel: LogLevel.INFO,
      enableConsoleOutput: true,
      enableMetrics: true,
      maxExecutionMetrics: 10000,
      maxRuleMetrics: 50000,
      maxExpressionMetrics: 50000,
      customLogger: undefined,
      ...config
    };
  }

  /**
   * Generates a unique execution ID for tracking related operations
   */
  generateExecutionId(): string {
    return `exec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Logs the start of a validation execution
   */
  logValidationStart(executionId: string, context: ValidationContext): void {
    const message = `Starting validation execution ${executionId}`;
    const metadata = {
      executionId,
      operation: context.operation,
      instanceId: this.extractInstanceId(context.instance),
      modifiedProperties: context.modifiedProperties,
      currentState: context.currentState,
      targetState: context.targetState
    };

    this.log(LogLevel.INFO, message, metadata);
  }

  /**
   * Logs the completion of a validation execution with metrics
   */
  logValidationComplete(
    executionId: string,
    context: ValidationContext,
    result: ValidationResult,
    duration: number,
    executedRules: ValidationRule[]
  ): void {
    const success = result.valid;
    const message = `Validation execution ${executionId} completed in ${duration}ms - ${success ? 'SUCCESS' : 'FAILED'}`;
    
    const metadata = {
      executionId,
      operation: context.operation,
      duration,
      rulesExecuted: executedRules.length,
      rulesSucceeded: executedRules.length - result.errors.length - result.warnings.length,
      rulesFailed: result.errors.length + result.warnings.length,
      success,
      errorCount: result.errors.length,
      warningCount: result.warnings.length,
      instanceId: this.extractInstanceId(context.instance)
    };

    this.log(success ? LogLevel.INFO : LogLevel.WARN, message, metadata);

    // Store execution metrics
    if (this.config.enableMetrics) {
      const executionMetrics: ValidationExecutionMetrics = {
        executionId,
        timestamp: new Date(),
        operation: context.operation,
        duration,
        rulesExecuted: executedRules.length,
        rulesSucceeded: executedRules.length - result.errors.length - result.warnings.length,
        rulesFailed: result.errors.length + result.warnings.length,
        success,
        errorCount: result.errors.length,
        warningCount: result.warnings.length,
        instanceId: this.extractInstanceId(context.instance),
        contextMetadata: context.metadata
      };

      this.storeExecutionMetrics(executionMetrics);
    }
  }

  /**
   * Logs the execution of a single rule
   */
  logRuleExecution(
    executionId: string,
    rule: ValidationRule,
    duration: number,
    success: boolean,
    errorMessage?: string,
    propertyPath?: string,
    operation?: string
  ): void {
    // Update rule execution frequency
    if (this.config.enableMetrics) {
      const currentCount = this.ruleExecutionCount.get(rule.id) || 0;
      this.ruleExecutionCount.set(rule.id, currentCount + 1);
    }

    const message = `Rule ${rule.name} (${rule.id}) executed in ${duration}ms - ${success ? 'PASSED' : 'FAILED'}`;
    const metadata = {
      executionId,
      ruleId: rule.id,
      ruleName: rule.name,
      duration,
      success,
      errorMessage,
      propertyPath,
      operation: operation || 'unknown',
      severity: rule.severity,
      priority: rule.priority
    };

    this.log(success ? LogLevel.DEBUG : LogLevel.WARN, message, metadata);

    // Store rule execution metrics
    if (this.config.enableMetrics) {
      const ruleMetrics: RuleExecutionMetrics = {
        ruleId: rule.id,
        ruleName: rule.name,
        executionId,
        timestamp: new Date(),
        duration,
        success,
        errorMessage,
        propertyPath,
        operation: operation || 'unknown'
      };

      this.storeRuleMetrics(ruleMetrics);
    }
  }

  /**
   * Logs expression evaluation events
   */
  logExpressionEvaluation(
    executionId: string,
    ruleId: string,
    expression: string,
    duration: number,
    success: boolean,
    errorMessage?: string,
    operation?: string
  ): void {
    const message = `Expression evaluation for rule ${ruleId} completed in ${duration}ms - ${success ? 'SUCCESS' : 'FAILED'}`;
    const metadata = {
      executionId,
      ruleId,
      expression: expression.length > 100 ? expression.substring(0, 100) + '...' : expression,
      duration,
      success,
      errorMessage,
      operation: operation || 'unknown'
    };

    this.log(success ? LogLevel.DEBUG : LogLevel.ERROR, message, metadata);

    // Store expression evaluation metrics
    if (this.config.enableMetrics) {
      const expressionMetrics: ExpressionEvaluationMetrics = {
        executionId,
        ruleId,
        expression,
        timestamp: new Date(),
        duration,
        success,
        errorMessage,
        operation: operation || 'unknown'
      };

      this.storeExpressionMetrics(expressionMetrics);
    }
  }

  /**
   * Logs general validation system events
   */
  logEvent(level: LogLevel, message: string, metadata?: Record<string, unknown>): void {
    this.log(level, message, metadata);
  }

  /**
   * Gets current validation statistics
   */
  getStatistics(): ValidationStatistics {
    const now = new Date();
    const totalExecutions = this.executionMetrics.length;
    const successfulExecutions = this.executionMetrics.filter(m => m.success).length;
    const failedExecutions = totalExecutions - successfulExecutions;
    
    const totalExecutionTime = this.executionMetrics.reduce((sum, m) => sum + m.duration, 0);
    const averageExecutionTime = totalExecutions > 0 ? totalExecutionTime / totalExecutions : 0;
    
    const totalRulesExecuted = this.executionMetrics.reduce((sum, m) => sum + m.rulesExecuted, 0);
    const expressionEvaluationErrors = this.expressionMetrics.filter(m => !m.success).length;

    return {
      totalExecutions,
      successfulExecutions,
      failedExecutions,
      averageExecutionTime,
      totalRulesExecuted,
      ruleExecutionFrequency: new Map(this.ruleExecutionCount),
      expressionEvaluationErrors,
      lastUpdated: now
    };
  }

  /**
   * Gets recent execution metrics
   */
  getRecentExecutions(limit: number = 100): ValidationExecutionMetrics[] {
    return this.executionMetrics
      .slice(-limit)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Gets rule execution frequency statistics
   */
  getRuleExecutionFrequency(): Map<string, number> {
    return new Map(this.ruleExecutionCount);
  }

  /**
   * Gets recent expression evaluation errors
   */
  getRecentExpressionErrors(limit: number = 100): ExpressionEvaluationMetrics[] {
    return this.expressionMetrics
      .filter(m => !m.success)
      .slice(-limit)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }

  /**
   * Clears all stored metrics (useful for testing or memory management)
   */
  clearMetrics(): void {
    this.executionMetrics = [];
    this.ruleMetrics = [];
    this.expressionMetrics = [];
    this.ruleExecutionCount.clear();
  }

  /**
   * Sets the log level
   */
  setLogLevel(level: LogLevel): void {
    this.config.logLevel = level;
  }

  /**
   * Internal logging method
   */
  private log(level: LogLevel, message: string, metadata?: Record<string, unknown>): void {
    // Check if this log level should be output
    if (!this.shouldLog(level)) {
      return;
    }

    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...metadata
    };

    // Use custom logger if provided
    if (this.config.customLogger) {
      this.config.customLogger(level, message, metadata);
      return;
    }

    // Default console output
    if (this.config.enableConsoleOutput) {
      const formattedMessage = `[${timestamp}] [${level.toUpperCase()}] ${message}`;
      
      switch (level) {
        case LogLevel.ERROR:
          console.error(formattedMessage, metadata || '');
          break;
        case LogLevel.WARN:
          console.warn(formattedMessage, metadata || '');
          break;
        case LogLevel.INFO:
          console.info(formattedMessage, metadata || '');
          break;
        case LogLevel.DEBUG:
          console.debug(formattedMessage, metadata || '');
          break;
      }
    }
  }

  /**
   * Determines if a log level should be output based on configuration
   */
  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
    const currentLevelIndex = levels.indexOf(this.config.logLevel);
    const messageLevelIndex = levels.indexOf(level);
    
    return messageLevelIndex >= currentLevelIndex;
  }

  /**
   * Extracts instance ID from instance data for logging
   */
  private extractInstanceId(instance: Record<string, unknown>): string | undefined {
    // Try common ID field names
    const idFields = ['id', '_id', 'instanceId', 'uuid'];
    
    for (const field of idFields) {
      const value = instance[field];
      if (typeof value === 'string' || typeof value === 'number') {
        return String(value);
      }
    }
    
    return undefined;
  }

  /**
   * Stores execution metrics with size limits
   */
  private storeExecutionMetrics(metrics: ValidationExecutionMetrics): void {
    this.executionMetrics.push(metrics);
    
    // Trim to max size if needed
    if (this.executionMetrics.length > this.config.maxExecutionMetrics) {
      this.executionMetrics = this.executionMetrics.slice(-this.config.maxExecutionMetrics);
    }
  }

  /**
   * Stores rule execution metrics with size limits
   */
  private storeRuleMetrics(metrics: RuleExecutionMetrics): void {
    this.ruleMetrics.push(metrics);
    
    // Trim to max size if needed
    if (this.ruleMetrics.length > this.config.maxRuleMetrics) {
      this.ruleMetrics = this.ruleMetrics.slice(-this.config.maxRuleMetrics);
    }
  }

  /**
   * Stores expression evaluation metrics with size limits
   */
  private storeExpressionMetrics(metrics: ExpressionEvaluationMetrics): void {
    this.expressionMetrics.push(metrics);
    
    // Trim to max size if needed
    if (this.expressionMetrics.length > this.config.maxExpressionMetrics) {
      this.expressionMetrics = this.expressionMetrics.slice(-this.config.maxExpressionMetrics);
    }
  }
}

/**
 * Default global logger instance
 */
export const defaultLogger = new ValidationLogger();

/**
 * Utility function to create a logger with custom configuration
 */
export function createLogger(config: LoggerConfig): ValidationLogger {
  return new ValidationLogger(config);
}
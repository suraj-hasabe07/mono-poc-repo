/**
 * Expression Evaluator
 * Safely evaluates custom JavaScript expressions in a sandboxed environment using isolated-vm
 */

import ivm from 'isolated-vm';
import { ExpressionContext, SyntaxValidationResult } from '../types';
import { expressionUtils } from './ExpressionUtils';
import { ValidationLogger, defaultLogger } from '../monitoring/ValidationLogger';

/**
 * Configuration for expression evaluation
 */
interface EvaluatorConfig {
  /**
   * Maximum execution time in milliseconds
   * @default 100
   */
  timeout?: number;

  /**
   * Maximum memory limit in MB
   * @default 8
   */
  memoryLimit?: number;

  /**
   * Use unsafe evaluation (for testing only)
   * @default false
   */
  useUnsafeEval?: boolean;

  /**
   * Enable expression compilation caching
   * @default true
   */
  enableCache?: boolean;

  /**
   * Maximum number of compiled expressions to cache
   * @default 1000
   */
  cacheSize?: number;

  /**
   * Custom logger instance (uses default logger if not provided)
   */
  logger?: ValidationLogger;
}

/**
 * Compiled expression cache entry
 */
interface CompiledExpression {
  expression: string;
  compiledFunction: Function;
  compiledAt: Date;
  accessCount: number;
  lastAccessed: Date;
}

/**
 * ExpressionEvaluator provides secure evaluation of JavaScript expressions
 * in a sandboxed environment with controlled access to context variables
 */
export class ExpressionEvaluator {
  private readonly timeout: number;
  private readonly memoryLimit: number;
  private readonly useUnsafeEval: boolean;
  private readonly enableCache: boolean;
  private readonly cacheSize: number;
  private readonly logger: ValidationLogger;
  
  // Expression compilation cache
  private readonly compiledExpressions: Map<string, CompiledExpression>;

  constructor(config: EvaluatorConfig = {}) {
    this.timeout = config.timeout ?? 100;
    this.memoryLimit = config.memoryLimit ?? 8;
    this.useUnsafeEval = config.useUnsafeEval ?? false;
    this.enableCache = config.enableCache ?? true;
    this.cacheSize = config.cacheSize ?? 1000;
    this.logger = config.logger ?? defaultLogger;
    
    this.compiledExpressions = new Map();
  }

  /**
   * Validates the syntax of a JavaScript expression
   * @param expression - The JavaScript expression to validate
   * @returns Validation result with any syntax errors
   */
  validateSyntax(expression: string): SyntaxValidationResult {
    const errors: string[] = [];

    if (!expression || typeof expression !== 'string') {
      errors.push('Expression must be a non-empty string');
      return { valid: false, errors };
    }

    if (expression.trim().length === 0) {
      errors.push('Expression cannot be empty or whitespace only');
      return { valid: false, errors };
    }

    try {
      // Try to parse the expression as a function body
      // Wrap in a function to check if it's valid JavaScript
      new Function('instance', 'originalInstance', 'operation', 'state', 'targetState', 'utils', expression);
      return { valid: true, errors: [] };
    } catch (error) {
      if (error instanceof Error) {
        errors.push(`Syntax error: ${error.message}`);
      } else {
        errors.push('Unknown syntax error');
      }
      return { valid: false, errors };
    }
  }

  /**
   * Evaluates a JavaScript expression in a secure sandboxed environment
   * @param expression - The JavaScript expression to evaluate
   * @param context - The execution context with instance data and utilities
   * @returns Promise resolving to boolean result (true = valid, false = invalid)
   * @throws Error if evaluation fails critically
   */
  async evaluate(expression: string, context: ExpressionContext): Promise<boolean> {
    // Validate syntax first
    const syntaxResult = this.validateSyntax(expression);
    if (!syntaxResult.valid) {
      throw new Error(`Invalid expression syntax: ${syntaxResult.errors.join(', ')}`);
    }

    // Use unsafe eval for testing if configured
    if (this.useUnsafeEval) {
      return this.evaluateUnsafe(expression, context);
    }

    try {
      // Create a new isolate (isolated VM instance)
      const isolate = new ivm.Isolate({ memoryLimit: this.memoryLimit });

      // Create a new context within the isolate
      const ivmContext = await isolate.createContext();

      // Prepare the context data to be transferred to the sandbox
      const contextData = {
        instance: context.instance,
        originalInstance: context.originalInstance ?? null,
        operation: context.operation,
        state: context.state ?? null,
        targetState: context.targetState ?? null,
      };

      // Transfer context data to the sandbox
      const jail = ivmContext.global;
      await jail.set('contextData', new ivm.ExternalCopy(contextData).copyInto());

      // Create utility functions in the sandbox
      // We need to serialize the utils as they can't be directly transferred
      const utilsCode = `
        const utils = {
          isEmpty: function(value) {
            if (value === null || value === undefined) return true;
            if (typeof value === 'string') return value.trim().length === 0;
            if (Array.isArray(value)) return value.length === 0;
            if (typeof value === 'object') return Object.keys(value).length === 0;
            return false;
          },
          isEmail: function(value) {
            if (typeof value !== 'string') return false;
            const emailRegex = /^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/;
            return emailRegex.test(value);
          },
          isUrl: function(value) {
            if (typeof value !== 'string') return false;
            try {
              new URL(value);
              return true;
            } catch {
              return false;
            }
          },
          matches: function(value, pattern) {
            if (typeof value !== 'string') return false;
            // Pattern should be a RegExp, but in sandbox we need to handle it carefully
            if (pattern instanceof RegExp) {
              return pattern.test(value);
            }
            // If pattern is a string, create a RegExp from it
            if (typeof pattern === 'string') {
              return new RegExp(pattern).test(value);
            }
            return false;
          },
          inRange: function(value, min, max) {
            if (typeof value !== 'number' || isNaN(value)) return false;
            if (typeof min !== 'number' || typeof max !== 'number') return false;
            return value >= min && value <= max;
          }
        };
      `;

      // Execute the utils code in the sandbox
      await ivmContext.eval(utilsCode);

      // Extract context variables
      const setupCode = `
        const instance = contextData.instance;
        const originalInstance = contextData.originalInstance;
        const operation = contextData.operation;
        const state = contextData.state;
        const targetState = contextData.targetState;
      `;

      await ivmContext.eval(setupCode);

      // Wrap the expression in a function that returns a boolean
      const wrappedExpression = `
        (function() {
          try {
            const result = (${expression});
            // Coerce to boolean
            return Boolean(result);
          } catch (error) {
            // If expression throws, treat as validation failure
            return false;
          }
        })()
      `;

      // Execute the expression with timeout
      const result = await ivmContext.eval(wrappedExpression, {
        timeout: this.timeout,
      });

      // Clean up
      ivmContext.release();
      isolate.dispose();

      // Return the boolean result
      return Boolean(result);
    } catch (error) {
      // Handle various error types
      if (error instanceof Error) {
        // Timeout errors
        if (error.message.includes('timeout') || error.message.includes('timed out')) {
          throw new Error(`Expression evaluation timed out after ${this.timeout}ms`);
        }

        // Memory errors
        if (error.message.includes('memory')) {
          throw new Error(`Expression evaluation exceeded memory limit of ${this.memoryLimit}MB`);
        }

        // Re-throw with context
        throw new Error(`Expression evaluation failed: ${error.message}`);
      }

      // Unknown error type
      throw new Error('Expression evaluation failed with unknown error');
    }
  }

  /**
   * Gets or compiles an expression for unsafe evaluation
   */
  private getCompiledExpression(expression: string): Function {
    if (!this.enableCache) {
      return new Function(
        'instance',
        'originalInstance', 
        'operation',
        'state',
        'utils',
        `return Boolean(${expression})`
      );
    }

    // Check cache first
    const cached = this.compiledExpressions.get(expression);
    if (cached) {
      cached.accessCount++;
      cached.lastAccessed = new Date();
      return cached.compiledFunction;
    }

    // Compile new expression
    const compiledFunction = new Function(
      'instance',
      'originalInstance', 
      'operation',
      'state',
      'targetState',
      'utils',
      `return Boolean(${expression})`
    );

    // Cache the compiled expression
    const compiledEntry: CompiledExpression = {
      expression,
      compiledFunction,
      compiledAt: new Date(),
      accessCount: 1,
      lastAccessed: new Date()
    };

    // Evict old entries if cache would exceed capacity
    if (this.compiledExpressions.size >= this.cacheSize) {
      this.evictLeastUsedExpression();
    }

    this.compiledExpressions.set(expression, compiledEntry);

    return compiledFunction;
  }

  /**
   * Evicts the least recently used expression from cache
   */
  private evictLeastUsedExpression(): void {
    let oldestEntry: [string, CompiledExpression] | null = null;
    let oldestTime = Date.now();

    for (const [key, entry] of this.compiledExpressions.entries()) {
      if (entry.lastAccessed.getTime() < oldestTime) {
        oldestTime = entry.lastAccessed.getTime();
        oldestEntry = [key, entry];
      }
    }

    if (oldestEntry) {
      this.compiledExpressions.delete(oldestEntry[0]);
    }
  }

  /**
   * Clears the expression compilation cache
   */
  clearCache(): void {
    this.compiledExpressions.clear();
  }

  /**
   * Gets cache statistics
   */
  getCacheStats(): { size: number; maxSize: number; hitRate?: number } {
    return {
      size: this.compiledExpressions.size,
      maxSize: this.cacheSize,
      // Could add hit rate tracking if needed
    };
  }

  /**
   * Unsafe evaluation for testing purposes only
   * DO NOT USE IN PRODUCTION
   */
  private evaluateUnsafe(expression: string, context: ExpressionContext): boolean {
    try {
      // Create utility functions
      const utils = {
        isEmpty: (value: any) => {
          if (value === null || value === undefined) return true;
          if (typeof value === 'string') return value.trim().length === 0;
          if (Array.isArray(value)) return value.length === 0;
          if (typeof value === 'object') return Object.keys(value).length === 0;
          return false;
        },
        isEmail: (value: any) => {
          if (typeof value !== 'string') return false;
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          return emailRegex.test(value);
        },
        isUrl: (value: any) => {
          if (typeof value !== 'string') return false;
          try {
            new URL(value);
            return true;
          } catch {
            return false;
          }
        },
        matches: (value: any, pattern: any) => {
          if (typeof value !== 'string') return false;
          if (pattern instanceof RegExp) {
            return pattern.test(value);
          }
          if (typeof pattern === 'string') {
            return new RegExp(pattern).test(value);
          }
          return false;
        },
        inRange: (value: any, min: number, max: number) => {
          if (typeof value !== 'number' || isNaN(value)) return false;
          if (typeof min !== 'number' || typeof max !== 'number') return false;
          return value >= min && value <= max;
        }
      };

      // Get or compile evaluation function
      const evalFunction = this.getCompiledExpression(expression);

      // Execute with context
      const result = evalFunction(
        context.instance,
        context.originalInstance,
        context.operation,
        context.state,
        context.targetState,
        utils
      );

      return Boolean(result);
    } catch (error) {
      // If expression throws, treat as validation failure
      return false;
    }
  }

  /**
   * Evaluates an expression and handles errors gracefully
   * Returns false for any evaluation errors instead of throwing
   * @param expression - The JavaScript expression to evaluate
   * @param context - The execution context
   * @returns Promise resolving to boolean (false if evaluation fails)
   */
  async evaluateSafe(expression: string, context: ExpressionContext): Promise<boolean> {
    try {
      return await this.evaluate(expression, context);
    } catch (error) {
      // Log the error for debugging but return false
      console.error('Expression evaluation error:', error);
      return false;
    }
  }

  /**
   * Evaluates an expression with comprehensive logging support
   * @param expression - The JavaScript expression to evaluate
   * @param context - The execution context
   * @param executionId - Execution ID for logging correlation
   * @param ruleId - Rule ID for logging correlation
   * @returns Promise resolving to boolean (false if evaluation fails)
   */
  async evaluateWithLogging(
    expression: string, 
    context: ExpressionContext, 
    executionId: string, 
    ruleId: string
  ): Promise<boolean> {
    const startTime = Date.now();
    
    try {
      const result = await this.evaluate(expression, context);
      const duration = Date.now() - startTime;
      
      // Log successful evaluation
      this.logger.logExpressionEvaluation(
        executionId,
        ruleId,
        expression,
        duration,
        true,
        undefined,
        context.operation
      );
      
      return result;
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      // Log failed evaluation with detailed context
      this.logger.logExpressionEvaluation(
        executionId,
        ruleId,
        expression,
        duration,
        false,
        errorMessage,
        context.operation
      );
      
      return false;
    }
  }
}

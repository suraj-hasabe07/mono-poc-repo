/**
 * ValidationEngine
 * Core component that executes validation rules against instance data
 */

import {
  ValidationContext,
  ValidationResult,
  ValidationRule,
  ValidationError,
  ValidationWarning,
  PropertyValidationResult,
  ExpressionContext,
  ValidatorDefinition,
} from '../types';
import { IRuleRepository } from '../rules/RuleRepository';
import { ValidatorRegistry } from '../validators/ValidatorRegistry';
import { ExpressionEvaluator } from '../expressions/ExpressionEvaluator';
import { PropertyPathResolver } from '../utils/PropertyPathResolver';
import { ErrorMessageFormatter } from '../errors/ErrorMessageFormatter';
import { StateTransitionValidator, StateTransitionResult } from '../state/StateTransitionValidator';
import { ValidationLogger, LogLevel, defaultLogger } from '../monitoring/ValidationLogger';
import { ValidationResultCache } from './ValidationResultCache';
import { ParallelExecutor } from './ParallelExecutor';

/**
 * Configuration for ValidationEngine performance optimizations
 */
interface ValidationEngineConfig {
  /**
   * Enable result caching for idempotent operations
   * @default true
   */
  enableResultCache?: boolean;

  /**
   * Enable parallel execution of independent rules
   * @default true
   */
  enableParallelExecution?: boolean;

  /**
   * Maximum number of rules to execute in parallel
   * @default 10
   */
  maxConcurrency?: number;

  /**
   * Result cache configuration
   */
  resultCacheConfig?: {
    maxSize?: number;
    ttl?: number;
  };

  /**
   * Custom logger instance (uses default logger if not provided)
   */
  logger?: ValidationLogger;
}

export class ValidationEngine {
  private expressionEvaluator: ExpressionEvaluator;
  private stateTransitionValidator: StateTransitionValidator;
  private resultCache: ValidationResultCache;
  private parallelExecutor: ParallelExecutor;
  private config: ValidationEngineConfig;
  private logger: ValidationLogger;

  constructor(
    private ruleRepository: IRuleRepository,
    private validatorRegistry: ValidatorRegistry,
    expressionEvaluator?: ExpressionEvaluator,
    stateTransitionValidator?: StateTransitionValidator,
    config: ValidationEngineConfig = {}
  ) {
    this.config = {
      enableResultCache: true,
      enableParallelExecution: true,
      maxConcurrency: 10,
      ...config
    };

    this.expressionEvaluator = expressionEvaluator ?? new ExpressionEvaluator();
    this.stateTransitionValidator = stateTransitionValidator ?? new StateTransitionValidator();
    
    // Initialize performance optimization components
    this.resultCache = new ValidationResultCache({
      enabled: this.config.enableResultCache,
      ...this.config.resultCacheConfig
    });
    
    this.parallelExecutor = new ParallelExecutor({
      enabled: this.config.enableParallelExecution,
      maxConcurrency: this.config.maxConcurrency
    });

    // Initialize logger
    this.logger = this.config.logger ?? defaultLogger;
  }

  /**
   * Validates instance data against applicable rules
   */
  async validate(context: ValidationContext): Promise<ValidationResult> {
    const executionId = this.logger.generateExecutionId();
    const startTime = Date.now();

    // Log validation start
    this.logger.logValidationStart(executionId, context);

    try {
      // Load applicable rules
      const rules = await this.loadApplicableRules(context);

      // Check result cache for idempotent operations
      const ruleVersions = this.getRuleVersions(rules);
      const cachedResult = this.resultCache.get(context, ruleVersions);
      if (cachedResult) {
        this.logger.logEvent(LogLevel.INFO, `Validation execution ${executionId} returned cached result`, {
          executionId,
          operation: context.operation,
          rulesCount: rules.length
        });
        return cachedResult;
      }

      // Sort rules by priority first, then by dependencies
      const sortedRules = this.sortRulesByDependencies(
        this.sortRulesByPriority(rules)
      );

      // Execute rules with parallel execution support and timing
      const ruleResults = await this.parallelExecutor.executeRules(
        sortedRules,
        context,
        async (rule, ctx) => {
          const ruleStartTime = Date.now();
          const result = await this.executeRule(rule, ctx, executionId);
          const ruleDuration = Date.now() - ruleStartTime;

          // Log individual rule execution
          this.logger.logRuleExecution(
            executionId,
            rule,
            ruleDuration,
            result.valid,
            result.valid ? undefined : result.message,
            result.propertyPath,
            ctx.operation
          );

          return result;
        }
      );

      // Collect results
      const errors: ValidationError[] = [];
      const warnings: ValidationWarning[] = [];
      const executedRules: string[] = [];

      for (let i = 0; i < sortedRules.length; i++) {
        const rule = sortedRules[i];
        const result = ruleResults[i];

        executedRules.push(rule.id);

        if (!result.valid) {
          // Create error or warning based on severity with proper formatting
          const failure = this.createFailure(
            rule, 
            result.propertyPath, 
            result.message, 
            result.code, 
            context,
            result.variables || {}
          );

          if (rule.severity === 'error') {
            errors.push(failure as ValidationError);
          } else {
            warnings.push(failure as ValidationWarning);
          }
        }
      }

      // Determine overall validity (valid if no errors, warnings are allowed)
      const valid = errors.length === 0;

      const validationResult: ValidationResult = {
        valid,
        errors,
        warnings,
        executedRules,
      };

      // Cache the result for future use
      this.resultCache.put(context, ruleVersions, validationResult);

      // Log validation completion
      const duration = Date.now() - startTime;
      this.logger.logValidationComplete(executionId, context, validationResult, duration, sortedRules);

      return validationResult;
    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      this.logger.logEvent(LogLevel.ERROR, `Validation execution ${executionId} failed after ${duration}ms`, {
        executionId,
        operation: context.operation,
        error: errorMessage,
        duration
      });

      // Re-throw the error after logging
      throw error;
    }
  }

  /**
   * Validates a specific property
   */
  async validateProperty(
    propertyPath: string,
    value: unknown,
    context: ValidationContext
  ): Promise<PropertyValidationResult> {
    // Load rules applicable to this property
    const allRules = await this.loadApplicableRules(context);
    const propertyRules = allRules.filter(rule =>
      rule.targetProperties.includes(propertyPath)
    );

    // Sort by priority
    const sortedRules = this.sortRulesByPriority(propertyRules);

    // Execute rules
    const errors: ValidationError[] = [];

    for (const rule of sortedRules) {
      const result = await this.executeRule(rule, context);

      if (!result.valid && rule.severity === 'error') {
        errors.push(this.createFailure(
          rule, 
          result.propertyPath, 
          result.message, 
          result.code, 
          context,
          result.variables || {}
        ) as ValidationError);
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Validates a state transition using state machine rules and regular validation rules
   */
  async validateStateTransition(
    fromState: string,
    toState: string,
    context: ValidationContext
  ): Promise<ValidationResult> {
    // First, validate the state transition using state machine rules
    const stateTransitionResult = await this.stateTransitionValidator.validateStateTransition(
      fromState,
      toState,
      context,
      this.expressionEvaluator
    );

    // Update context with state information for regular validation
    const stateContext: ValidationContext = {
      ...context,
      currentState: fromState,
      targetState: toState,
      operation: 'state_transition',
    };

    // Run regular validation rules that apply to state transitions
    const regularValidationResult = await this.validate(stateContext);

    // Combine results from state transition validation and regular validation
    const combinedErrors = [
      ...stateTransitionResult.errors,
      ...regularValidationResult.errors
    ];

    const combinedWarnings = [
      ...stateTransitionResult.warnings,
      ...regularValidationResult.warnings
    ];

    // Create enhanced result with state transition information
    const result: ValidationResult & { validTargetStates?: string[] } = {
      valid: combinedErrors.length === 0,
      errors: combinedErrors,
      warnings: combinedWarnings,
      executedRules: regularValidationResult.executedRules,
      validTargetStates: stateTransitionResult.validTargetStates
    };

    return result;
  }

  /**
   * Registers a state machine rule for state transition validation
   */
  registerStateMachineRule(rule: import('../state/StateTransitionValidator').StateMachineRule): void {
    this.stateTransitionValidator.registerStateMachineRule(rule);
  }

  /**
   * Removes a state machine rule
   */
  removeStateMachineRule(ruleId: string): void {
    this.stateTransitionValidator.removeStateMachineRule(ruleId);
  }

  /**
   * Gets all registered state machine rules
   */
  getStateMachineRules(): import('../state/StateTransitionValidator').StateMachineRule[] {
    return this.stateTransitionValidator.getStateMachineRules();
  }

  /**
   * Gets valid target states from the current state
   */
  async getValidTargetStates(fromState: string, context: ValidationContext): Promise<string[]> {
    return this.stateTransitionValidator.getValidTargetStates(fromState, context, this.expressionEvaluator);
  }

  /**
   * Loads rules applicable to the given context
   */
  private async loadApplicableRules(context: ValidationContext): Promise<ValidationRule[]> {
    // Get all enabled rules
    const allRules = await this.ruleRepository.findAll({ enabled: true });

    // Filter rules based on conditions (now async)
    const applicableRules: ValidationRule[] = [];
    for (const rule of allRules) {
      if (await this.isRuleApplicable(rule, context)) {
        applicableRules.push(rule);
      }
    }

    // For update operations with modifiedProperties, include rules that target modified properties
    // AND rules that depend on modified properties (dependency-triggered revalidation)
    if (context.operation === 'update' && context.modifiedProperties && context.modifiedProperties.length > 0) {
      const relevantRules = new Set<ValidationRule>();
      const modifiedProps = new Set(context.modifiedProperties);
      
      // Keep adding rules until no new dependencies are found (transitive closure)
      let foundNewDependencies = true;
      while (foundNewDependencies) {
        foundNewDependencies = false;
        
        for (const rule of applicableRules) {
          // Skip if rule is already included
          if (relevantRules.has(rule)) {
            continue;
          }
          
          // Include rule if it targets a modified property
          const targetsModifiedProperty = rule.targetProperties.some(targetProp => 
            modifiedProps.has(targetProp)
          );
          
          // Include rule if it depends on a modified property
          const dependsOnModifiedProperty = rule.validator.dependsOn?.some(depProp => 
            modifiedProps.has(depProp)
          ) ?? false;
          
          if (targetsModifiedProperty || dependsOnModifiedProperty) {
            relevantRules.add(rule);
            foundNewDependencies = true;
            
            // Add this rule's target properties to the modified set for next iteration
            // This handles transitive dependencies (A -> B -> C)
            for (const targetProp of rule.targetProperties) {
              modifiedProps.add(targetProp);
            }
          }
        }
      }
      
      return Array.from(relevantRules);
    }

    return applicableRules;
  }

  /**
   * Checks if a rule is applicable to the given context
   */
  private async isRuleApplicable(rule: ValidationRule, context: ValidationContext): Promise<boolean> {
    if (!rule.conditions) {
      return true; // No conditions means always applicable
    }

    const { type, operations, states, expression } = rule.conditions;

    // Check operation condition
    if (type === 'operation' && operations) {
      if (!operations.includes(context.operation)) {
        return false;
      }
    }

    // Check state condition
    if (type === 'state' && states && context.currentState) {
      if (!states.includes(context.currentState)) {
        return false;
      }
    }

    // Check expression condition
    if (type === 'expression' && expression) {
      try {
        const expressionContext: ExpressionContext = {
          instance: context.instance,
          originalInstance: context.originalInstance,
          operation: context.operation,
          state: context.currentState,
          targetState: context.targetState,
          utils: {
            isEmpty: (value: unknown) => value === null || value === undefined || value === '',
            isEmail: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
            isUrl: (value: string) => {
              try { new URL(value); return true; } catch { return false; }
            },
            matches: (value: string, pattern: RegExp) => pattern.test(value),
            inRange: (value: number, min: number, max: number) => value >= min && value <= max
          }
        };

        // Expression should return true for the rule to be applicable
        return await this.expressionEvaluator.evaluateSafe(expression, expressionContext);
      } catch (error) {
        // If expression evaluation fails, consider rule not applicable
        console.error(`Error evaluating rule condition expression for rule ${rule.id}:`, error);
        return false;
      }
    }

    return true;
  }

  /**
   * Sorts rules by priority (ascending order - lower priority number executes first)
   */
  private sortRulesByPriority(rules: ValidationRule[]): ValidationRule[] {
    return [...rules].sort((a, b) => a.priority - b.priority);
  }

  /**
   * Sorts rules by dependencies using topological sort
   * Rules that depend on properties validated by other rules execute after those rules
   */
  private sortRulesByDependencies(rules: ValidationRule[]): ValidationRule[] {
    // Build dependency graph
    const graph = new Map<string, Set<string>>(); // rule id -> set of rule ids that depend on it
    const ruleMap = new Map<string, ValidationRule>();
    const propertyToRules = new Map<string, string[]>(); // property -> rule ids that validate it

    // Initialize structures
    for (const rule of rules) {
      ruleMap.set(rule.id, rule);
      graph.set(rule.id, new Set());

      // Track which rules validate which properties
      for (const prop of rule.targetProperties) {
        if (!propertyToRules.has(prop)) {
          propertyToRules.set(prop, []);
        }
        propertyToRules.get(prop)!.push(rule.id);
      }
    }

    // Build dependencies based on validator.dependsOn
    // If rule B depends on property validated by rule A, then A -> B (A must execute before B)
    for (const rule of rules) {
      const dependsOn = rule.validator.dependsOn || [];
      
      for (const depProperty of dependsOn) {
        // Find rules that validate this property
        const dependencyRules = propertyToRules.get(depProperty) || [];
        
        for (const depRuleId of dependencyRules) {
          // Don't create self-dependencies
          if (depRuleId !== rule.id) {
            // depRuleId must execute before rule.id
            graph.get(depRuleId)!.add(rule.id);
            


          }
        }
      }
    }

    // Perform topological sort using Kahn's algorithm
    const inDegree = new Map<string, number>();
    for (const rule of rules) {
      inDegree.set(rule.id, 0);
    }

    // Calculate in-degrees (number of dependencies each rule has)
    for (const [ruleId, dependents] of graph.entries()) {
      for (const dependentId of dependents) {
        inDegree.set(dependentId, (inDegree.get(dependentId) || 0) + 1);
      }
    }

    // Priority-aware topological sort
    // Instead of using a simple queue, we'll select the next rule based on priority
    const sorted: ValidationRule[] = [];
    const processed = new Set<string>();
    
    while (processed.size < rules.length) {
      // Find all rules with no remaining dependencies
      const availableRules: ValidationRule[] = [];
      for (const [ruleId, degree] of inDegree.entries()) {
        if (degree === 0 && !processed.has(ruleId)) {
          const rule = ruleMap.get(ruleId);
          if (rule) {
            availableRules.push(rule);
          }
        }
      }

      if (availableRules.length === 0) {
        // No available rules - there might be a cycle, return original order
        return rules;
      }

      // Sort available rules by priority and take the first one
      availableRules.sort((a, b) => a.priority - b.priority);
      const nextRule = availableRules[0];
      
      sorted.push(nextRule);
      processed.add(nextRule.id);
      
      // Mark this rule as processed by setting its in-degree to -1
      inDegree.set(nextRule.id, -1);

      // Process all rules that depend on this rule
      const dependents = graph.get(nextRule.id) || new Set();
      for (const dependentId of dependents) {
        const currentDegree = inDegree.get(dependentId) || 0;
        if (currentDegree > 0) {
          inDegree.set(dependentId, currentDegree - 1);
        }
      }
    }

    // If we couldn't sort all rules, there's a cycle (shouldn't happen if validation is correct)
    // In that case, return the original order
    if (sorted.length !== rules.length) {
      return rules;
    }

    return sorted;
  }

  /**
   * Gets rule versions for cache key generation
   */
  private getRuleVersions(rules: ValidationRule[]): Map<string, string> {
    const versions = new Map<string, string>();
    
    for (const rule of rules) {
      // Use updatedAt timestamp as version identifier
      const version = rule.updatedAt?.toISOString() || rule.createdAt?.toISOString() || 'unknown';
      versions.set(rule.id, version);
    }
    
    return versions;
  }

  /**
   * Invalidates cache entries when rules change
   */
  invalidateCache(ruleId?: string): void {
    if (ruleId) {
      this.resultCache.invalidateByRuleId(ruleId);
    } else {
      this.resultCache.clear();
    }
  }

  /**
   * Gets performance statistics
   */
  getPerformanceStats(): {
    resultCache: ReturnType<ValidationResultCache['getStats']>;
    expressionCache: ReturnType<ExpressionEvaluator['getCacheStats']>;
    parallelExecutor: ReturnType<ParallelExecutor['getConfig']>;
  } {
    return {
      resultCache: this.resultCache.getStats(),
      expressionCache: this.expressionEvaluator.getCacheStats(),
      parallelExecutor: this.parallelExecutor.getConfig()
    };
  }

  /**
   * Cleans up expired cache entries
   */
  cleanupCaches(): void {
    this.resultCache.cleanupExpired();
    // Expression cache cleanup is handled automatically via LRU
  }

  /**
   * Executes a single validation rule
   */
  private async executeRule(
    rule: ValidationRule,
    context: ValidationContext,
    executionId?: string
  ): Promise<{ ruleId: string; valid: boolean; propertyPath: string; message: string; code: string; variables?: Record<string, unknown> }> {
    const { validator, targetProperties } = rule;

    // Validate all target properties for this rule
    for (const propertyPath of targetProperties) {
      const resolution = PropertyPathResolver.resolvePath(context.instance, propertyPath);
      const value = resolution.value;
      const actualPath = resolution.fullPath;

      // Handle null/undefined values based on validator specification
      if (value === null || value === undefined) {
        const allowNull = validator.allowNull ?? false;
        
        if (!allowNull) {
          // If null is not allowed and value is null/undefined, fail validation
          return {
            ruleId: rule.id,
            valid: false,
            propertyPath: actualPath,
            message: `${actualPath} cannot be null or undefined`,
            code: 'NULL_VALUE',
            variables: { value, actualPath }
          };
        } else {
          // If null is allowed, skip validation for this property and continue to next
          continue;
        }
      }

      // Execute the validator for this property
      const validationResult = await this.executeValidator(validator, value, actualPath, context, executionId);
      
      // If any property fails validation, return the failure immediately
      if (!validationResult.valid) {
        return {
          ruleId: rule.id,
          valid: false,
          propertyPath: actualPath,
          message: validationResult.message,
          code: validationResult.code,
          variables: validationResult.variables
        };
      }
    }

    // If all properties passed validation, return success
    // Use the first property path for the success result
    const firstPropertyPath = targetProperties[0];
    const firstResolution = PropertyPathResolver.resolvePath(context.instance, firstPropertyPath);
    
    return {
      ruleId: rule.id,
      valid: true,
      propertyPath: firstResolution.fullPath,
      message: 'Validation passed',
      code: 'VALIDATION_PASSED',
      variables: {}
    };
  }

  /**
   * Executes a validator against a value
   */
  private async executeValidator(
    validator: ValidatorDefinition,
    value: unknown,
    propertyPath: string,
    context: ValidationContext,
    executionId?: string
  ): Promise<{ valid: boolean; message: string; code: string; variables?: Record<string, unknown> }> {
    if (validator.type === 'built-in' && validator.name) {
      // Execute built-in validator
      const validatorInstance = this.validatorRegistry.getValidator(validator.name);
      
      if (!validatorInstance) {
        return {
          valid: false,
          message: `Validator ${validator.name} not found`,
          code: 'VALIDATOR_NOT_FOUND',
          variables: { validatorName: validator.name }
        };
      }

      const result = validatorInstance.validate(value, validator.params ?? {}, context);
      
      return {
        valid: result.valid,
        message: result.message ?? 'Validation failed',
        code: result.code ?? 'VALIDATION_FAILED',
        variables: { 
          value, 
          propertyPath, 
          validatorName: validator.name,
          params: validator.params,
          ...validator.params
        }
      };
    } else if (validator.type === 'custom' && validator.expression) {
      // Execute custom expression validation
      try {
        const expressionContext: ExpressionContext = {
          instance: context.instance,
          originalInstance: context.originalInstance,
          operation: context.operation,
          state: context.currentState,
          targetState: context.targetState,
          utils: {
            isEmpty: (value: unknown) => value === null || value === undefined || value === '',
            isEmail: (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value),
            isUrl: (value: string) => {
              try { new URL(value); return true; } catch { return false; }
            },
            matches: (value: string, pattern: RegExp) => pattern.test(value),
            inRange: (value: number, min: number, max: number) => value >= min && value <= max
          }
        };

        // Evaluate the expression - true means validation passes
        const isValid = executionId 
          ? await this.expressionEvaluator.evaluateWithLogging(validator.expression, expressionContext, executionId, 'custom-rule')
          : await this.expressionEvaluator.evaluateSafe(validator.expression, expressionContext);

        return {
          valid: isValid,
          message: isValid ? 'Validation passed' : 'Custom validation failed',
          code: isValid ? 'CUSTOM_VALIDATION_PASSED' : 'CUSTOM_VALIDATION_FAILED',
          variables: { 
            value, 
            propertyPath, 
            expression: validator.expression,
            operation: context.operation,
            state: context.currentState
          }
        };
      } catch (error) {
        return {
          valid: false,
          message: `Expression evaluation error: ${error instanceof Error ? error.message : 'Unknown error'}`,
          code: 'EXPRESSION_ERROR',
          variables: { 
            value, 
            propertyPath, 
            expression: validator.expression,
            error: error instanceof Error ? error.message : 'Unknown error'
          }
        };
      }
    }

    return {
      valid: false,
      message: 'Invalid validator configuration',
      code: 'INVALID_VALIDATOR',
      variables: { propertyPath, validatorType: validator.type }
    };
  }

  /**
   * Gets a property value from an object using property path resolution
   * Supports dot notation and array indexing
   */
  private getPropertyValue(obj: Record<string, unknown>, path: string): unknown {
    return PropertyPathResolver.getValue(obj, path);
  }

  /**
   * Creates a validation failure (error or warning) with proper formatting
   */
  private createFailure(
    rule: ValidationRule,
    propertyPath: string,
    message: string,
    code: string,
    context: ValidationContext,
    variables: Record<string, unknown> = {}
  ): ValidationError | ValidationWarning {
    return ErrorMessageFormatter.createCompleteError(
      rule,
      propertyPath,
      context,
      message,
      code,
      variables
    ) as ValidationError | ValidationWarning;
  }
}

/**
 * Parallel Executor
 * Executes independent validation rules in parallel to improve performance
 */

import { ValidationRule, ValidationContext } from '../types';

/**
 * Configuration for parallel execution
 */
interface ParallelExecutorConfig {
  /**
   * Maximum number of rules to execute in parallel
   * @default 10
   */
  maxConcurrency?: number;

  /**
   * Enable parallel execution (can be disabled for debugging)
   * @default true
   */
  enabled?: boolean;
}

/**
 * Rule execution result
 */
interface RuleExecutionResult {
  ruleId: string;
  valid: boolean;
  propertyPath: string;
  message: string;
  code: string;
  variables?: Record<string, unknown>;
  error?: Error;
}

/**
 * Dependency graph for rules
 */
interface DependencyGraph {
  nodes: Set<string>;
  edges: Map<string, Set<string>>; // rule -> dependencies
  dependents: Map<string, Set<string>>; // rule -> rules that depend on it
}

/**
 * Parallel execution engine for validation rules
 */
export class ParallelExecutor {
  private readonly maxConcurrency: number;
  private readonly enabled: boolean;

  constructor(config: ParallelExecutorConfig = {}) {
    this.maxConcurrency = config.maxConcurrency ?? 10;
    this.enabled = config.enabled ?? true;
  }

  /**
   * Executes rules in parallel while respecting dependencies
   */
  async executeRules(
    rules: ValidationRule[],
    context: ValidationContext,
    executeRule: (rule: ValidationRule, context: ValidationContext) => Promise<RuleExecutionResult>
  ): Promise<RuleExecutionResult[]> {
    if (!this.enabled || rules.length <= 1) {
      // Fall back to sequential execution
      return this.executeSequentially(rules, context, executeRule);
    }

    // Build dependency graph
    const dependencyGraph = this.buildDependencyGraph(rules);

    // Execute rules in dependency order with parallelization
    return this.executeWithDependencies(rules, dependencyGraph, context, executeRule);
  }

  /**
   * Builds a dependency graph from rules
   */
  private buildDependencyGraph(rules: ValidationRule[]): DependencyGraph {
    const graph: DependencyGraph = {
      nodes: new Set(),
      edges: new Map(),
      dependents: new Map()
    };

    // Create property to rules mapping
    const propertyToRules = new Map<string, string[]>();
    
    for (const rule of rules) {
      graph.nodes.add(rule.id);
      graph.edges.set(rule.id, new Set());
      graph.dependents.set(rule.id, new Set());

      // Track which rules validate which properties
      for (const prop of rule.targetProperties) {
        if (!propertyToRules.has(prop)) {
          propertyToRules.set(prop, []);
        }
        propertyToRules.get(prop)!.push(rule.id);
      }
    }

    // Build dependencies based on validator.dependsOn
    for (const rule of rules) {
      const dependsOn = rule.validator.dependsOn || [];
      
      for (const depProperty of dependsOn) {
        // Find rules that validate this property
        const dependencyRules = propertyToRules.get(depProperty) || [];
        
        for (const depRuleId of dependencyRules) {
          if (depRuleId !== rule.id) {
            // rule depends on depRuleId
            graph.edges.get(rule.id)!.add(depRuleId);
            graph.dependents.get(depRuleId)!.add(rule.id);
          }
        }
      }
    }

    return graph;
  }

  /**
   * Executes rules with dependency management and parallelization
   */
  private async executeWithDependencies(
    rules: ValidationRule[],
    graph: DependencyGraph,
    context: ValidationContext,
    executeRule: (rule: ValidationRule, context: ValidationContext) => Promise<RuleExecutionResult>
  ): Promise<RuleExecutionResult[]> {
    const ruleMap = new Map<string, ValidationRule>();
    for (const rule of rules) {
      ruleMap.set(rule.id, rule);
    }

    const results: RuleExecutionResult[] = [];
    const completed = new Set<string>();
    const inProgress = new Set<string>();
    const failed = new Set<string>();

    // Calculate in-degrees (number of dependencies)
    const inDegree = new Map<string, number>();
    for (const ruleId of graph.nodes) {
      inDegree.set(ruleId, graph.edges.get(ruleId)!.size);
    }

    // Execute rules in waves
    while (completed.size < rules.length) {
      // Find rules ready to execute (no pending dependencies)
      const readyRules: ValidationRule[] = [];
      
      for (const [ruleId, degree] of inDegree.entries()) {
        if (degree === 0 && !completed.has(ruleId) && !inProgress.has(ruleId) && !failed.has(ruleId)) {
          const rule = ruleMap.get(ruleId);
          if (rule) {
            readyRules.push(rule);
          }
        }
      }

      if (readyRules.length === 0) {
        // No more rules can be executed - might be a cycle or all failed
        break;
      }

      // Sort ready rules by priority for consistent execution order
      readyRules.sort((a, b) => a.priority - b.priority);

      // Execute ready rules in parallel (up to maxConcurrency)
      const batches = this.createBatches(readyRules, this.maxConcurrency);
      
      for (const batch of batches) {
        // Mark rules as in progress
        for (const rule of batch) {
          inProgress.add(rule.id);
        }

        // Execute batch in parallel
        const batchPromises = batch.map(async (rule) => {
          try {
            const result = await executeRule(rule, context);
            return { rule, result, success: true };
          } catch (error) {
            return { 
              rule, 
              result: {
                ruleId: rule.id,
                valid: false,
                propertyPath: rule.targetProperties[0] || '',
                message: `Rule execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
                code: 'EXECUTION_ERROR',
                error: error instanceof Error ? error : new Error('Unknown error')
              } as RuleExecutionResult,
              success: false 
            };
          }
        });

        const batchResults = await Promise.all(batchPromises);

        // Process batch results
        for (const { rule, result, success } of batchResults) {
          inProgress.delete(rule.id);
          
          if (success) {
            completed.add(rule.id);
          } else {
            failed.add(rule.id);
          }
          
          results.push(result);

          // Update in-degrees for dependent rules
          const dependents = graph.dependents.get(rule.id) || new Set();
          for (const dependentId of dependents) {
            const currentDegree = inDegree.get(dependentId) || 0;
            if (currentDegree > 0) {
              inDegree.set(dependentId, currentDegree - 1);
            }
          }
        }
      }
    }

    // Sort results to match input rule order
    const ruleIdToIndex = new Map<string, number>();
    for (let i = 0; i < rules.length; i++) {
      ruleIdToIndex.set(rules[i].id, i);
    }

    results.sort((a, b) => {
      const indexA = ruleIdToIndex.get(a.ruleId) ?? 0;
      const indexB = ruleIdToIndex.get(b.ruleId) ?? 0;
      return indexA - indexB;
    });

    return results;
  }

  /**
   * Creates batches of rules for parallel execution
   */
  private createBatches<T>(items: T[], batchSize: number): T[][] {
    const batches: T[][] = [];
    
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }
    
    return batches;
  }

  /**
   * Falls back to sequential execution
   */
  private async executeSequentially(
    rules: ValidationRule[],
    context: ValidationContext,
    executeRule: (rule: ValidationRule, context: ValidationContext) => Promise<RuleExecutionResult>
  ): Promise<RuleExecutionResult[]> {
    const results: RuleExecutionResult[] = [];
    
    for (const rule of rules) {
      try {
        const result = await executeRule(rule, context);
        results.push(result);
      } catch (error) {
        results.push({
          ruleId: rule.id,
          valid: false,
          propertyPath: rule.targetProperties[0] || '',
          message: `Rule execution failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
          code: 'EXECUTION_ERROR',
          error: error instanceof Error ? error : new Error('Unknown error')
        });
      }
    }
    
    return results;
  }

  /**
   * Gets configuration
   */
  getConfig(): { maxConcurrency: number; enabled: boolean } {
    return {
      maxConcurrency: this.maxConcurrency,
      enabled: this.enabled
    };
  }
}
/**
 * Performance Configuration
 * Centralized configuration for all validation performance optimizations
 */

/**
 * Performance optimization configuration
 */
export interface PerformanceConfig {
  /**
   * Rule caching configuration
   */
  ruleCache?: {
    /**
     * Enable rule caching
     * @default true
     */
    enabled?: boolean;

    /**
     * Maximum number of rules to cache
     * @default 1000
     */
    capacity?: number;
  };

  /**
   * Expression compilation caching configuration
   */
  expressionCache?: {
    /**
     * Enable expression compilation caching
     * @default true
     */
    enabled?: boolean;

    /**
     * Maximum number of compiled expressions to cache
     * @default 1000
     */
    capacity?: number;
  };

  /**
   * Validation result caching configuration
   */
  resultCache?: {
    /**
     * Enable validation result caching
     * @default true
     */
    enabled?: boolean;

    /**
     * Maximum number of results to cache
     * @default 5000
     */
    maxSize?: number;

    /**
     * Time-to-live for cache entries in milliseconds
     * @default 300000 (5 minutes)
     */
    ttl?: number;
  };

  /**
   * Parallel execution configuration
   */
  parallelExecution?: {
    /**
     * Enable parallel execution of independent rules
     * @default true
     */
    enabled?: boolean;

    /**
     * Maximum number of rules to execute in parallel
     * @default 10
     */
    maxConcurrency?: number;
  };

  /**
   * Expression evaluation configuration
   */
  expressionEvaluation?: {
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
  };

  /**
   * Cache cleanup configuration
   */
  cacheCleanup?: {
    /**
     * Enable automatic cache cleanup
     * @default true
     */
    enabled?: boolean;

    /**
     * Cleanup interval in milliseconds
     * @default 600000 (10 minutes)
     */
    interval?: number;
  };
}

/**
 * Default performance configuration
 */
export const DEFAULT_PERFORMANCE_CONFIG: Required<PerformanceConfig> = {
  ruleCache: {
    enabled: true,
    capacity: 1000,
  },
  expressionCache: {
    enabled: true,
    capacity: 1000,
  },
  resultCache: {
    enabled: true,
    maxSize: 5000,
    ttl: 300000, // 5 minutes
  },
  parallelExecution: {
    enabled: true,
    maxConcurrency: 10,
  },
  expressionEvaluation: {
    timeout: 100,
    memoryLimit: 8,
  },
  cacheCleanup: {
    enabled: true,
    interval: 600000, // 10 minutes
  },
};

/**
 * Merges user configuration with defaults
 */
export function mergePerformanceConfig(userConfig: PerformanceConfig = {}): Required<PerformanceConfig> {
  return {
    ruleCache: {
      ...DEFAULT_PERFORMANCE_CONFIG.ruleCache,
      ...userConfig.ruleCache,
    },
    expressionCache: {
      ...DEFAULT_PERFORMANCE_CONFIG.expressionCache,
      ...userConfig.expressionCache,
    },
    resultCache: {
      ...DEFAULT_PERFORMANCE_CONFIG.resultCache,
      ...userConfig.resultCache,
    },
    parallelExecution: {
      ...DEFAULT_PERFORMANCE_CONFIG.parallelExecution,
      ...userConfig.parallelExecution,
    },
    expressionEvaluation: {
      ...DEFAULT_PERFORMANCE_CONFIG.expressionEvaluation,
      ...userConfig.expressionEvaluation,
    },
    cacheCleanup: {
      ...DEFAULT_PERFORMANCE_CONFIG.cacheCleanup,
      ...userConfig.cacheCleanup,
    },
  };
}

/**
 * Performance monitoring interface
 */
export interface PerformanceMonitor {
  /**
   * Records validation execution time
   */
  recordValidationTime(duration: number, ruleCount: number): void;

  /**
   * Records cache hit/miss
   */
  recordCacheHit(cacheType: 'rule' | 'expression' | 'result', hit: boolean): void;

  /**
   * Records parallel execution metrics
   */
  recordParallelExecution(rulesExecuted: number, parallelBatches: number): void;

  /**
   * Gets performance statistics
   */
  getStats(): PerformanceStats;
}

/**
 * Performance statistics
 */
export interface PerformanceStats {
  validation: {
    totalExecutions: number;
    averageExecutionTime: number;
    totalRulesExecuted: number;
  };
  cache: {
    rule: { hits: number; misses: number; hitRate: number };
    expression: { hits: number; misses: number; hitRate: number };
    result: { hits: number; misses: number; hitRate: number };
  };
  parallelExecution: {
    totalParallelExecutions: number;
    averageParallelBatches: number;
    averageRulesPerExecution: number;
  };
}

/**
 * Simple performance monitor implementation
 */
export class SimplePerformanceMonitor implements PerformanceMonitor {
  private stats: PerformanceStats = {
    validation: {
      totalExecutions: 0,
      averageExecutionTime: 0,
      totalRulesExecuted: 0,
    },
    cache: {
      rule: { hits: 0, misses: 0, hitRate: 0 },
      expression: { hits: 0, misses: 0, hitRate: 0 },
      result: { hits: 0, misses: 0, hitRate: 0 },
    },
    parallelExecution: {
      totalParallelExecutions: 0,
      averageParallelBatches: 0,
      averageRulesPerExecution: 0,
    },
  };

  recordValidationTime(duration: number, ruleCount: number): void {
    const currentTotal = this.stats.validation.averageExecutionTime * this.stats.validation.totalExecutions;
    this.stats.validation.totalExecutions++;
    this.stats.validation.averageExecutionTime = (currentTotal + duration) / this.stats.validation.totalExecutions;
    this.stats.validation.totalRulesExecuted += ruleCount;
  }

  recordCacheHit(cacheType: 'rule' | 'expression' | 'result', hit: boolean): void {
    const cache = this.stats.cache[cacheType];
    if (hit) {
      cache.hits++;
    } else {
      cache.misses++;
    }
    cache.hitRate = cache.hits / (cache.hits + cache.misses);
  }

  recordParallelExecution(rulesExecuted: number, parallelBatches: number): void {
    const currentBatchTotal = this.stats.parallelExecution.averageParallelBatches * this.stats.parallelExecution.totalParallelExecutions;
    const currentRulesTotal = this.stats.parallelExecution.averageRulesPerExecution * this.stats.parallelExecution.totalParallelExecutions;
    
    this.stats.parallelExecution.totalParallelExecutions++;
    this.stats.parallelExecution.averageParallelBatches = (currentBatchTotal + parallelBatches) / this.stats.parallelExecution.totalParallelExecutions;
    this.stats.parallelExecution.averageRulesPerExecution = (currentRulesTotal + rulesExecuted) / this.stats.parallelExecution.totalParallelExecutions;
  }

  getStats(): PerformanceStats {
    return JSON.parse(JSON.stringify(this.stats)); // Deep clone
  }

  reset(): void {
    this.stats = {
      validation: {
        totalExecutions: 0,
        averageExecutionTime: 0,
        totalRulesExecuted: 0,
      },
      cache: {
        rule: { hits: 0, misses: 0, hitRate: 0 },
        expression: { hits: 0, misses: 0, hitRate: 0 },
        result: { hits: 0, misses: 0, hitRate: 0 },
      },
      parallelExecution: {
        totalParallelExecutions: 0,
        averageParallelBatches: 0,
        averageRulesPerExecution: 0,
      },
    };
  }
}
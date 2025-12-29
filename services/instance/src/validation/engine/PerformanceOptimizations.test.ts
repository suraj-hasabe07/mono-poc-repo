/**
 * Performance Optimizations Tests
 * Tests for caching, parallel execution, and other performance features
 */

import { describe, it, expect, beforeEach } from 'vitest';
import { ValidationEngine } from './ValidationEngine';
import { ValidationResultCache } from './ValidationResultCache';
import { ParallelExecutor } from './ParallelExecutor';
import { ExpressionEvaluator } from '../expressions/ExpressionEvaluator';
import { ValidatorRegistry } from '../validators/ValidatorRegistry';
import { createDefaultRegistry } from '../validators/createDefaultRegistry';
import { ValidationRule, ValidationContext } from '../types';

// Mock repository for testing
class MockRuleRepository {
  private rules: ValidationRule[] = [];

  async findAll(filter?: any): Promise<ValidationRule[]> {
    let filtered = this.rules.filter(rule => rule.enabled);
    
    if (filter?.severity) {
      filtered = filtered.filter(rule => rule.severity === filter.severity);
    }
    
    return filtered;
  }

  async findById(id: string): Promise<ValidationRule | null> {
    return this.rules.find(rule => rule.id === id) || null;
  }

  async create(rule: any): Promise<ValidationRule> {
    const newRule: ValidationRule = {
      id: `rule-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date(),
      severity: 'error',
      ...rule,
    };
    this.rules.push(newRule);
    return newRule;
  }

  async update(id: string, updates: any): Promise<ValidationRule> {
    const index = this.rules.findIndex(rule => rule.id === id);
    if (index === -1) throw new Error('Rule not found');
    
    this.rules[index] = { ...this.rules[index], ...updates, updatedAt: new Date() };
    return this.rules[index];
  }

  async delete(id: string): Promise<void> {
    const index = this.rules.findIndex(rule => rule.id === id);
    if (index !== -1) {
      this.rules.splice(index, 1);
    }
  }

  async setStatus(id: string, enabled: boolean): Promise<void> {
    const rule = this.rules.find(rule => rule.id === id);
    if (rule) {
      rule.enabled = enabled;
      rule.updatedAt = new Date();
    }
  }

  // Helper method for tests
  addRule(rule: Partial<ValidationRule>): ValidationRule {
    const newRule: ValidationRule = {
      id: `rule-${Date.now()}-${Math.random()}`,
      name: 'Test Rule',
      enabled: true,
      priority: 0,
      severity: 'error',
      targetProperties: ['test'],
      validator: { type: 'built-in', name: 'required' },
      createdAt: new Date(),
      updatedAt: new Date(),
      ...rule,
    };
    this.rules.push(newRule);
    return newRule;
  }

  clear(): void {
    this.rules = [];
  }
}

describe('Performance Optimizations', () => {
  let mockRepository: MockRuleRepository;
  let validatorRegistry: ValidatorRegistry;
  let expressionEvaluator: ExpressionEvaluator;
  let validationEngine: ValidationEngine;

  beforeEach(() => {
    mockRepository = new MockRuleRepository();
    validatorRegistry = createDefaultRegistry();
    expressionEvaluator = new ExpressionEvaluator({ 
      enableCache: true,
      cacheSize: 100 
    });
    
    validationEngine = new ValidationEngine(
      mockRepository,
      validatorRegistry,
      expressionEvaluator,
      undefined,
      {
        enableResultCache: true,
        enableParallelExecution: true,
        maxConcurrency: 5,
        resultCacheConfig: {
          maxSize: 100,
          ttl: 60000 // 1 minute for testing
        }
      }
    );
  });

  describe('ValidationResultCache', () => {
    it('should cache and retrieve validation results', async () => {
      const cache = new ValidationResultCache({ maxSize: 10, ttl: 60000 });
      
      const context: ValidationContext = {
        operation: 'create',
        instance: { name: 'test', email: 'test@example.com' }
      };
      
      const ruleVersions = new Map([['rule1', '2023-01-01']]);
      
      const result = {
        valid: true,
        errors: [],
        warnings: [],
        executedRules: ['rule1']
      };

      // Cache should be empty initially
      expect(cache.get(context, ruleVersions)).toBeNull();

      // Store result in cache
      cache.put(context, ruleVersions, result);

      // Should retrieve cached result
      const cachedResult = cache.get(context, ruleVersions);
      expect(cachedResult).toEqual(result);
      expect(cachedResult).not.toBe(result); // Should be a clone
    });

    it('should handle cache expiration', async () => {
      const cache = new ValidationResultCache({ maxSize: 10, ttl: 1 }); // 1ms TTL
      
      const context: ValidationContext = {
        operation: 'create',
        instance: { name: 'test' }
      };
      
      const ruleVersions = new Map([['rule1', '2023-01-01']]);
      const result = { valid: true, errors: [], warnings: [], executedRules: [] };

      cache.put(context, ruleVersions, result);
      
      // Wait for expiration
      await new Promise(resolve => setTimeout(resolve, 10));
      
      // Should return null for expired entry
      expect(cache.get(context, ruleVersions)).toBeNull();
    });

    it('should evict least recently used entries when full', () => {
      const cache = new ValidationResultCache({ maxSize: 2, ttl: 60000 });
      
      const context1: ValidationContext = { operation: 'create', instance: { id: 1 } };
      const context2: ValidationContext = { operation: 'create', instance: { id: 2 } };
      const context3: ValidationContext = { operation: 'create', instance: { id: 3 } };
      
      const ruleVersions = new Map([['rule1', '2023-01-01']]);
      const result = { valid: true, errors: [], warnings: [], executedRules: [] };

      // Fill cache to capacity
      cache.put(context1, ruleVersions, result);
      cache.put(context2, ruleVersions, result);
      
      // Both should be cached
      expect(cache.get(context1, ruleVersions)).not.toBeNull();
      expect(cache.get(context2, ruleVersions)).not.toBeNull();
      
      // Access context1 to make it more recently used than context2
      cache.get(context1, ruleVersions);
      
      // Add third entry (should evict least recently used)
      cache.put(context3, ruleVersions, result);
      
      // Cache should still be at max capacity
      expect(cache.getStats().size).toBe(2);
      
      // context3 should definitely be in cache (just added)
      expect(cache.get(context3, ruleVersions)).not.toBeNull();
      
      // context1 should be in cache (recently accessed)
      expect(cache.get(context1, ruleVersions)).not.toBeNull();
    });
  });

  describe('ExpressionEvaluator Caching', () => {
    it('should cache compiled expressions', async () => {
      const evaluator = new ExpressionEvaluator({ 
        enableCache: true, 
        cacheSize: 10,
        useUnsafeEval: true // For testing
      });
      
      const context = {
        instance: { value: 5 },
        operation: 'create',
        utils: {}
      };

      const expression = 'instance.value > 0';
      
      // First evaluation should compile and cache
      const result1 = await evaluator.evaluate(expression, context);
      expect(result1).toBe(true);
      
      // Second evaluation should use cached compilation
      const result2 = await evaluator.evaluate(expression, context);
      expect(result2).toBe(true);
      
      // Cache stats should show usage
      const stats = evaluator.getCacheStats();
      expect(stats.size).toBe(1);
      expect(stats.maxSize).toBe(10);
    });

    it('should evict old expressions when cache is full', async () => {
      const evaluator = new ExpressionEvaluator({ 
        enableCache: true, 
        cacheSize: 2,
        useUnsafeEval: true
      });
      
      const context = {
        instance: { value: 5 },
        operation: 'create',
        utils: {}
      };

      // Fill cache to capacity
      await evaluator.evaluate('instance.value > 0', context);
      await evaluator.evaluate('instance.value < 10', context);
      
      expect(evaluator.getCacheStats().size).toBe(2);
      
      // Add third expression (should evict oldest and maintain size of 2)
      await evaluator.evaluate('instance.value === 5', context);
      
      // Cache should still be at max capacity (2), not 3
      expect(evaluator.getCacheStats().size).toBe(2);
    });
  });

  describe('ParallelExecutor', () => {
    it('should execute independent rules in parallel', async () => {
      const executor = new ParallelExecutor({ maxConcurrency: 3 });
      
      const rules: ValidationRule[] = [
        {
          id: 'rule1',
          name: 'Rule 1',
          enabled: true,
          priority: 1,
          severity: 'error',
          targetProperties: ['prop1'],
          validator: { type: 'built-in', name: 'required' },
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 'rule2', 
          name: 'Rule 2',
          enabled: true,
          priority: 2,
          severity: 'error',
          targetProperties: ['prop2'],
          validator: { type: 'built-in', name: 'required' },
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const context: ValidationContext = {
        operation: 'create',
        instance: { prop1: 'value1', prop2: 'value2' }
      };

      let executionOrder: string[] = [];
      
      const executeRule = async (rule: ValidationRule) => {
        // Simulate some async work
        await new Promise(resolve => setTimeout(resolve, 10));
        executionOrder.push(rule.id);
        
        return {
          ruleId: rule.id,
          valid: true,
          propertyPath: rule.targetProperties[0],
          message: 'Success',
          code: 'SUCCESS'
        };
      };

      const results = await executor.executeRules(rules, context, executeRule);
      
      expect(results).toHaveLength(2);
      expect(results[0].ruleId).toBe('rule1');
      expect(results[1].ruleId).toBe('rule2');
      expect(executionOrder).toEqual(['rule1', 'rule2']);
    });

    it('should respect rule dependencies', async () => {
      const executor = new ParallelExecutor({ maxConcurrency: 3 });
      
      const rules: ValidationRule[] = [
        {
          id: 'rule1',
          name: 'Rule 1',
          enabled: true,
          priority: 1,
          severity: 'error',
          targetProperties: ['prop1'],
          validator: { type: 'built-in', name: 'required' },
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 'rule2',
          name: 'Rule 2', 
          enabled: true,
          priority: 2,
          severity: 'error',
          targetProperties: ['prop2'],
          validator: { 
            type: 'built-in', 
            name: 'required',
            dependsOn: ['prop1'] // Depends on prop1 validated by rule1
          },
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];

      const context: ValidationContext = {
        operation: 'create',
        instance: { prop1: 'value1', prop2: 'value2' }
      };

      let executionOrder: string[] = [];
      
      const executeRule = async (rule: ValidationRule) => {
        executionOrder.push(rule.id);
        
        return {
          ruleId: rule.id,
          valid: true,
          propertyPath: rule.targetProperties[0],
          message: 'Success',
          code: 'SUCCESS'
        };
      };

      await executor.executeRules(rules, context, executeRule);
      
      // Rule1 should execute before Rule2 due to dependency
      expect(executionOrder.indexOf('rule1')).toBeLessThan(executionOrder.indexOf('rule2'));
    });
  });

  describe('ValidationEngine Integration', () => {
    it('should use result caching for identical validation contexts', async () => {
      // Add a simple rule
      mockRepository.addRule({
        name: 'Required Name',
        targetProperties: ['name'],
        validator: { type: 'built-in', name: 'required' }
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { name: 'John Doe', email: 'john@example.com' }
      };

      // First validation
      const result1 = await validationEngine.validate(context);
      
      // Second validation with same context should use cache
      const result2 = await validationEngine.validate(context);
      
      expect(result1).toEqual(result2);
      expect(result1.valid).toBe(true);
      
      // Check performance stats
      const stats = validationEngine.getPerformanceStats();
      expect(stats.resultCache.size).toBeGreaterThan(0);
    });

    it('should invalidate cache when rules change', async () => {
      const rule = mockRepository.addRule({
        name: 'Required Name',
        targetProperties: ['name'],
        validator: { type: 'built-in', name: 'required' }
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { name: 'John Doe' }
      };

      // First validation
      await validationEngine.validate(context);
      
      // Invalidate cache
      validationEngine.invalidateCache(rule.id);
      
      // Second validation should not use cache
      const result = await validationEngine.validate(context);
      expect(result.valid).toBe(true);
    });

    it('should cleanup expired cache entries', async () => {
      // Add a rule
      mockRepository.addRule({
        name: 'Required Name',
        targetProperties: ['name'],
        validator: { type: 'built-in', name: 'required' }
      });

      const context: ValidationContext = {
        operation: 'create',
        instance: { name: 'John Doe' }
      };

      // Validate to populate cache
      await validationEngine.validate(context);
      
      // Cleanup caches
      validationEngine.cleanupCaches();
      
      // Should still work after cleanup
      const result = await validationEngine.validate(context);
      expect(result.valid).toBe(true);
    });
  });
});
/**
 * Validation Result Cache
 * Caches validation results for idempotent operations to improve performance
 */

import { ValidationContext, ValidationResult } from '../types';
import crypto from 'crypto';

/**
 * Cache entry for validation results
 */
interface ValidationCacheEntry {
  key: string;
  result: ValidationResult;
  createdAt: Date;
  accessCount: number;
  lastAccessed: Date;
}

/**
 * Configuration for validation result caching
 */
interface ValidationCacheConfig {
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

  /**
   * Enable cache (can be disabled for testing)
   * @default true
   */
  enabled?: boolean;
}

/**
 * Validation Result Cache implementation
 * Uses LRU eviction with TTL expiration
 */
export class ValidationResultCache {
  private readonly cache: Map<string, ValidationCacheEntry>;
  private readonly maxSize: number;
  private readonly ttl: number;
  private readonly enabled: boolean;

  constructor(config: ValidationCacheConfig = {}) {
    this.cache = new Map();
    this.maxSize = config.maxSize ?? 5000;
    this.ttl = config.ttl ?? 300000; // 5 minutes
    this.enabled = config.enabled ?? true;
  }

  /**
   * Generates a cache key for a validation context
   */
  private generateCacheKey(context: ValidationContext, ruleVersions: Map<string, string>): string {
    // Create a deterministic hash of the validation context and rule versions
    const contextData = {
      operation: context.operation,
      instance: this.sortObject(context.instance),
      originalInstance: context.originalInstance ? this.sortObject(context.originalInstance) : null,
      modifiedProperties: context.modifiedProperties?.sort(),
      currentState: context.currentState,
      targetState: context.targetState,
      ruleVersions: Array.from(ruleVersions.entries()).sort()
    };

    const contextString = JSON.stringify(contextData);
    return crypto.createHash('sha256').update(contextString).digest('hex');
  }

  /**
   * Recursively sorts object properties for consistent hashing
   */
  private sortObject(obj: any): any {
    if (obj === null || obj === undefined) {
      return obj;
    }

    if (Array.isArray(obj)) {
      return obj.map(item => this.sortObject(item));
    }

    if (typeof obj === 'object') {
      const sorted: any = {};
      const keys = Object.keys(obj).sort();
      for (const key of keys) {
        sorted[key] = this.sortObject(obj[key]);
      }
      return sorted;
    }

    return obj;
  }

  /**
   * Gets a cached validation result
   */
  get(context: ValidationContext, ruleVersions: Map<string, string>): ValidationResult | null {
    if (!this.enabled) {
      return null;
    }

    const key = this.generateCacheKey(context, ruleVersions);
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    // Check if entry has expired
    const now = new Date();
    if (now.getTime() - entry.createdAt.getTime() > this.ttl) {
      this.cache.delete(key);
      return null;
    }

    // Update access statistics
    entry.accessCount++;
    entry.lastAccessed = now;

    return entry.result;
  }

  /**
   * Stores a validation result in the cache
   */
  put(context: ValidationContext, ruleVersions: Map<string, string>, result: ValidationResult): void {
    if (!this.enabled) {
      return;
    }

    const key = this.generateCacheKey(context, ruleVersions);
    const now = new Date();

    // Evict old entries if cache would exceed capacity
    if (this.cache.size >= this.maxSize) {
      this.evictLeastRecentlyUsed();
    }

    const entry: ValidationCacheEntry = {
      key,
      result: this.deepClone(result), // Clone to prevent mutations
      createdAt: now,
      accessCount: 1,
      lastAccessed: now
    };

    this.cache.set(key, entry);
  }

  /**
   * Invalidates cache entries that might be affected by rule changes
   */
  invalidateByRuleId(ruleId: string): void {
    // For simplicity, we'll clear the entire cache when a rule changes
    // In a more sophisticated implementation, we could track which cache entries
    // are affected by specific rules
    this.clear();
  }

  /**
   * Clears expired entries from the cache
   */
  cleanupExpired(): void {
    const now = new Date();
    const expiredKeys: string[] = [];

    for (const [key, entry] of this.cache.entries()) {
      if (now.getTime() - entry.createdAt.getTime() > this.ttl) {
        expiredKeys.push(key);
      }
    }

    for (const key of expiredKeys) {
      this.cache.delete(key);
    }
  }

  /**
   * Evicts the least recently used entry
   */
  private evictLeastRecentlyUsed(): void {
    let lruKey: string | null = null;
    let lruTime = Date.now();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.lastAccessed.getTime() < lruTime) {
        lruTime = entry.lastAccessed.getTime();
        lruKey = key;
      }
    }

    if (lruKey) {
      this.cache.delete(lruKey);
    }
  }

  /**
   * Deep clones an object to prevent mutations
   */
  private deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Clears the entire cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Gets cache statistics
   */
  getStats(): {
    size: number;
    maxSize: number;
    hitRate?: number;
    expiredEntries: number;
  } {
    const now = new Date();
    let expiredCount = 0;

    for (const entry of this.cache.values()) {
      if (now.getTime() - entry.createdAt.getTime() > this.ttl) {
        expiredCount++;
      }
    }

    return {
      size: this.cache.size,
      maxSize: this.maxSize,
      expiredEntries: expiredCount
    };
  }

  /**
   * Enables or disables the cache
   */
  setEnabled(enabled: boolean): void {
    (this as any).enabled = enabled;
    if (!enabled) {
      this.clear();
    }
  }
}
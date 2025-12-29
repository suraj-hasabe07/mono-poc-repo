/**
 * LRU Cache for validation rules
 * Provides fast access to frequently used rules
 */

import { ValidationRule } from '../types';

/**
 * Node in the doubly-linked list for LRU tracking
 */
class CacheNode {
  constructor(
    public key: string,
    public value: ValidationRule,
    public prev: CacheNode | null = null,
    public next: CacheNode | null = null
  ) {}
}

/**
 * LRU Cache implementation for validation rules
 */
export class RuleLRUCache {
  private capacity: number;
  private cache: Map<string, CacheNode>;
  private head: CacheNode | null = null;
  private tail: CacheNode | null = null;

  constructor(capacity: number = 1000) {
    this.capacity = capacity;
    this.cache = new Map();
  }

  /**
   * Gets a rule from the cache
   */
  get(id: string): ValidationRule | null {
    const node = this.cache.get(id);
    if (!node) {
      return null;
    }

    // Move to front (most recently used)
    this.moveToFront(node);
    return node.value;
  }

  /**
   * Puts a rule in the cache
   */
  put(id: string, rule: ValidationRule): void {
    const existing = this.cache.get(id);
    
    if (existing) {
      // Update existing node
      existing.value = rule;
      this.moveToFront(existing);
      return;
    }

    // Create new node
    const newNode = new CacheNode(id, rule);
    this.cache.set(id, newNode);

    // Add to front
    if (!this.head) {
      this.head = newNode;
      this.tail = newNode;
    } else {
      newNode.next = this.head;
      this.head.prev = newNode;
      this.head = newNode;
    }

    // Evict if over capacity
    if (this.cache.size > this.capacity) {
      this.evictLRU();
    }
  }

  /**
   * Removes a rule from the cache
   */
  remove(id: string): void {
    const node = this.cache.get(id);
    if (!node) {
      return;
    }

    this.removeNode(node);
    this.cache.delete(id);
  }

  /**
   * Clears the entire cache
   */
  clear(): void {
    this.cache.clear();
    this.head = null;
    this.tail = null;
  }

  /**
   * Gets the current size of the cache
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Checks if a rule is in the cache
   */
  has(id: string): boolean {
    return this.cache.has(id);
  }

  /**
   * Moves a node to the front of the list
   */
  private moveToFront(node: CacheNode): void {
    if (node === this.head) {
      return;
    }

    // Remove from current position
    this.removeNode(node);

    // Add to front
    node.next = this.head;
    node.prev = null;
    if (this.head) {
      this.head.prev = node;
    }
    this.head = node;

    if (!this.tail) {
      this.tail = node;
    }
  }

  /**
   * Removes a node from the list
   */
  private removeNode(node: CacheNode): void {
    if (node.prev) {
      node.prev.next = node.next;
    } else {
      this.head = node.next;
    }

    if (node.next) {
      node.next.prev = node.prev;
    } else {
      this.tail = node.prev;
    }
  }

  /**
   * Evicts the least recently used item
   */
  private evictLRU(): void {
    if (!this.tail) {
      return;
    }

    const lruNode = this.tail;
    this.removeNode(lruNode);
    this.cache.delete(lruNode.key);
  }
}

/**
 * Cached Rule Repository wrapper
 * Wraps a repository with LRU caching
 */
export class CachedRuleRepository {
  private cache: RuleLRUCache;

  constructor(
    private repository: any, // IRuleRepository
    cacheCapacity: number = 1000
  ) {
    this.cache = new RuleLRUCache(cacheCapacity);
  }

  async findById(id: string): Promise<any> {
    // Check cache first
    const cached = this.cache.get(id);
    if (cached) {
      return cached;
    }

    // Fetch from repository
    const rule = await this.repository.findById(id);
    if (rule) {
      this.cache.put(id, rule);
    }
    return rule;
  }

  async create(rule: any): Promise<any> {
    const created = await this.repository.create(rule);
    this.cache.put(created.id, created);
    return created;
  }

  async update(id: string, updates: any): Promise<any> {
    const updated = await this.repository.update(id, updates);
    this.cache.put(id, updated);
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
    this.cache.remove(id);
  }

  async setStatus(id: string, enabled: boolean): Promise<void> {
    await this.repository.setStatus(id, enabled);
    // Invalidate cache entry to force refresh
    this.cache.remove(id);
  }

  async findAll(filter?: any): Promise<any[]> {
    // For findAll, we bypass cache and go directly to repository
    // This ensures we get the most up-to-date filtered results
    return this.repository.findAll(filter);
  }

  async getAuditLog(ruleId: string): Promise<any[]> {
    return this.repository.getAuditLog(ruleId);
  }

  /**
   * Clears the cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

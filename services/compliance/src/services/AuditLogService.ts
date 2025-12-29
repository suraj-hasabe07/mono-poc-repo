/**
 * Audit Log Service
 * Manages creation, storage, and querying of audit records
 */

import { AuditRecord } from '../models/AuditRecord';
import { v4 as uuidv4 } from 'uuid';

export interface AuditQueryFilters {
  object_id?: string;
  action_type?: string;
  start_date?: string; // ISO8601 format
  end_date?: string; // ISO8601 format
}

/**
 * AuditLogService manages audit records with in-memory storage
 * Provides methods to create, query, and retrieve audit trails
 */
export class AuditLogService {
  private auditRecords: Map<string, AuditRecord> = new Map();

  /**
   * Creates and stores a new audit record
   * Generates an ID and timestamp if not provided
   */
  async createAuditRecord(record: Omit<AuditRecord, 'id' | 'timestamp'>): Promise<AuditRecord> {
    const auditRecord: AuditRecord = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      ...record,
    };

    this.auditRecords.set(auditRecord.id, auditRecord);
    return auditRecord;
  }

  /**
   * Queries audit records based on filters
   * Returns results in chronological order
   */
  async queryAuditLog(filters: AuditQueryFilters): Promise<AuditRecord[]> {
    let results = Array.from(this.auditRecords.values());

    // Apply filters
    if (filters.object_id) {
      results = results.filter(record => record.object_id === filters.object_id);
    }

    if (filters.action_type) {
      results = results.filter(record => record.action_type === filters.action_type);
    }

    if (filters.start_date) {
      results = results.filter(record => record.timestamp >= filters.start_date!);
    }

    if (filters.end_date) {
      results = results.filter(record => record.timestamp <= filters.end_date!);
    }

    // Sort by timestamp in ascending order (chronological)
    results.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

    return results;
  }

  /**
   * Gets the complete audit trail for a specific object
   * Returns all records for that object in chronological order
   */
  async getAuditTrail(objectId: string): Promise<AuditRecord[]> {
    return this.queryAuditLog({ object_id: objectId });
  }

  /**
   * Clears all audit records (useful for testing)
   */
  clear(): void {
    this.auditRecords.clear();
  }

  /**
   * Gets the total count of audit records
   */
  getRecordCount(): number {
    return this.auditRecords.size;
  }
}

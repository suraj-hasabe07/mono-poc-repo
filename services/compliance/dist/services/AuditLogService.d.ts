/**
 * Audit Log Service
 * Manages creation, storage, and querying of audit records
 */
import { AuditRecord } from '../models/AuditRecord';
export interface AuditQueryFilters {
    object_id?: string;
    action_type?: string;
    start_date?: string;
    end_date?: string;
}
/**
 * AuditLogService manages audit records with in-memory storage
 * Provides methods to create, query, and retrieve audit trails
 */
export declare class AuditLogService {
    private auditRecords;
    /**
     * Creates and stores a new audit record
     * Generates an ID and timestamp if not provided
     */
    createAuditRecord(record: Omit<AuditRecord, 'id' | 'timestamp'>): Promise<AuditRecord>;
    /**
     * Queries audit records based on filters
     * Returns results in chronological order
     */
    queryAuditLog(filters: AuditQueryFilters): Promise<AuditRecord[]>;
    /**
     * Gets the complete audit trail for a specific object
     * Returns all records for that object in chronological order
     */
    getAuditTrail(objectId: string): Promise<AuditRecord[]>;
    /**
     * Clears all audit records (useful for testing)
     */
    clear(): void;
    /**
     * Gets the total count of audit records
     */
    getRecordCount(): number;
}
//# sourceMappingURL=AuditLogService.d.ts.map
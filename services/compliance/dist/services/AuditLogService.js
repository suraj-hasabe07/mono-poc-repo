"use strict";
/**
 * Audit Log Service
 * Manages creation, storage, and querying of audit records
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogService = void 0;
const uuid_1 = require("uuid");
/**
 * AuditLogService manages audit records with in-memory storage
 * Provides methods to create, query, and retrieve audit trails
 */
class AuditLogService {
    constructor() {
        this.auditRecords = new Map();
    }
    /**
     * Creates and stores a new audit record
     * Generates an ID and timestamp if not provided
     */
    async createAuditRecord(record) {
        const auditRecord = {
            id: (0, uuid_1.v4)(),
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
    async queryAuditLog(filters) {
        let results = Array.from(this.auditRecords.values());
        // Apply filters
        if (filters.object_id) {
            results = results.filter(record => record.object_id === filters.object_id);
        }
        if (filters.action_type) {
            results = results.filter(record => record.action_type === filters.action_type);
        }
        if (filters.start_date) {
            results = results.filter(record => record.timestamp >= filters.start_date);
        }
        if (filters.end_date) {
            results = results.filter(record => record.timestamp <= filters.end_date);
        }
        // Sort by timestamp in ascending order (chronological)
        results.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
        return results;
    }
    /**
     * Gets the complete audit trail for a specific object
     * Returns all records for that object in chronological order
     */
    async getAuditTrail(objectId) {
        return this.queryAuditLog({ object_id: objectId });
    }
    /**
     * Clears all audit records (useful for testing)
     */
    clear() {
        this.auditRecords.clear();
    }
    /**
     * Gets the total count of audit records
     */
    getRecordCount() {
        return this.auditRecords.size;
    }
}
exports.AuditLogService = AuditLogService;
//# sourceMappingURL=AuditLogService.js.map
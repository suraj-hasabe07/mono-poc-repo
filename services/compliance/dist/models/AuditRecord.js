"use strict";
/**
 * AuditRecord Model
 * Represents a detailed log entry capturing all changes to a BusinessObject
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateAuditRecord = validateAuditRecord;
exports.serializeAuditRecord = serializeAuditRecord;
exports.deserializeAuditRecord = deserializeAuditRecord;
/**
 * Validates that an AuditRecord has all required fields with appropriate types
 */
function validateAuditRecord(record) {
    return (typeof record.id === 'string' &&
        typeof record.timestamp === 'string' &&
        typeof record.user_id === 'string' &&
        ['CREATE', 'UPDATE', 'DELETE'].includes(record.action_type) &&
        typeof record.object_id === 'string' &&
        typeof record.object_type === 'string' &&
        typeof record.changes_before === 'object' &&
        typeof record.changes_after === 'object');
}
/**
 * Serializes an AuditRecord to JSON
 */
function serializeAuditRecord(record) {
    return JSON.stringify(record);
}
/**
 * Deserializes a JSON string to an AuditRecord
 */
function deserializeAuditRecord(json) {
    const parsed = JSON.parse(json);
    if (!validateAuditRecord(parsed)) {
        throw new Error('Invalid AuditRecord structure');
    }
    return parsed;
}
//# sourceMappingURL=AuditRecord.js.map
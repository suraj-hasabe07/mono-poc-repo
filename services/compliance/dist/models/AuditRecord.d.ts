/**
 * AuditRecord Model
 * Represents a detailed log entry capturing all changes to a BusinessObject
 */
export type ActionType = 'CREATE' | 'UPDATE' | 'DELETE';
export interface AuditRecord {
    id: string;
    timestamp: string;
    user_id: string;
    action_type: ActionType;
    object_id: string;
    object_type: string;
    changes_before: Record<string, any>;
    changes_after: Record<string, any>;
}
/**
 * Validates that an AuditRecord has all required fields with appropriate types
 */
export declare function validateAuditRecord(record: any): record is AuditRecord;
/**
 * Serializes an AuditRecord to JSON
 */
export declare function serializeAuditRecord(record: AuditRecord): string;
/**
 * Deserializes a JSON string to an AuditRecord
 */
export declare function deserializeAuditRecord(json: string): AuditRecord;
//# sourceMappingURL=AuditRecord.d.ts.map
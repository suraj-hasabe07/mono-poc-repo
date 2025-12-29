/**
 * AuditRecord Model
 * Represents a detailed log entry capturing all changes to a BusinessObject
 */

export type ActionType = 'CREATE' | 'UPDATE' | 'DELETE';

export interface AuditRecord {
  id: string;
  timestamp: string; // ISO8601 format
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
export function validateAuditRecord(record: any): record is AuditRecord {
  return (
    typeof record.id === 'string' &&
    typeof record.timestamp === 'string' &&
    typeof record.user_id === 'string' &&
    ['CREATE', 'UPDATE', 'DELETE'].includes(record.action_type) &&
    typeof record.object_id === 'string' &&
    typeof record.object_type === 'string' &&
    typeof record.changes_before === 'object' &&
    typeof record.changes_after === 'object'
  );
}

/**
 * Serializes an AuditRecord to JSON
 */
export function serializeAuditRecord(record: AuditRecord): string {
  return JSON.stringify(record);
}

/**
 * Deserializes a JSON string to an AuditRecord
 */
export function deserializeAuditRecord(json: string): AuditRecord {
  const parsed = JSON.parse(json);
  if (!validateAuditRecord(parsed)) {
    throw new Error('Invalid AuditRecord structure');
  }
  return parsed;
}

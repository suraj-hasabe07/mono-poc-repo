/**
 * Notification Model
 * Represents a message sent to stakeholders about significant system events
 */

export interface Notification {
  id: string;
  timestamp: string; // ISO8601 format
  event_type: string;
  recipient_id: string;
  subject: string;
  body: string;
  audit_record_id: string;
  is_read: boolean;
}

/**
 * Validates that a Notification has all required fields with appropriate types
 */
export function validateNotification(notif: any): notif is Notification {
  return (
    typeof notif.id === 'string' &&
    typeof notif.timestamp === 'string' &&
    typeof notif.event_type === 'string' &&
    typeof notif.recipient_id === 'string' &&
    typeof notif.subject === 'string' &&
    typeof notif.body === 'string' &&
    typeof notif.audit_record_id === 'string' &&
    typeof notif.is_read === 'boolean'
  );
}

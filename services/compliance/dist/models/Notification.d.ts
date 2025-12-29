/**
 * Notification Model
 * Represents a message sent to stakeholders about significant system events
 */
export interface Notification {
    id: string;
    timestamp: string;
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
export declare function validateNotification(notif: any): notif is Notification;
//# sourceMappingURL=Notification.d.ts.map
"use strict";
/**
 * Notification Model
 * Represents a message sent to stakeholders about significant system events
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateNotification = validateNotification;
/**
 * Validates that a Notification has all required fields with appropriate types
 */
function validateNotification(notif) {
    return (typeof notif.id === 'string' &&
        typeof notif.timestamp === 'string' &&
        typeof notif.event_type === 'string' &&
        typeof notif.recipient_id === 'string' &&
        typeof notif.subject === 'string' &&
        typeof notif.body === 'string' &&
        typeof notif.audit_record_id === 'string' &&
        typeof notif.is_read === 'boolean');
}
//# sourceMappingURL=Notification.js.map
/**
 * NotificationCenter Component
 * Displays notifications in a notification center with unread indicators,
 * mark as read functionality, and real-time updates via polling
 */
import React from 'react';
interface NotificationCenterProps {
    userId: string;
    pollingInterval?: number;
    apiBaseUrl?: string;
}
/**
 * NotificationCenter Component
 * Displays a list of notifications with unread indicators and mark as read functionality
 */
export declare const NotificationCenter: React.FC<NotificationCenterProps>;
export default NotificationCenter;
//# sourceMappingURL=NotificationCenter.d.ts.map
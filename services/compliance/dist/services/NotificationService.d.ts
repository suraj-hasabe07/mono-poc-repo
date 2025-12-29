/**
 * Notification Service
 * Manages creation, storage, and retrieval of notifications
 */
import { Notification } from '../models/Notification';
/**
 * NotificationService manages notifications with in-memory storage
 * Provides methods to send, retrieve, and mark notifications as read
 */
export declare class NotificationService {
    private notifications;
    /**
     * Sends a notification to a user
     * Generates an ID and timestamp if not provided
     */
    sendNotification(notification: Omit<Notification, 'id' | 'timestamp'>): Promise<Notification>;
    /**
     * Retrieves all notifications for a specific user
     */
    getNotifications(userId: string): Promise<Notification[]>;
    /**
     * Marks a notification as read
     */
    markAsRead(notificationId: string): Promise<void>;
    /**
     * Clears all notifications (useful for testing)
     */
    clear(): void;
    /**
     * Gets the total count of notifications
     */
    getNotificationCount(): number;
}
//# sourceMappingURL=NotificationService.d.ts.map
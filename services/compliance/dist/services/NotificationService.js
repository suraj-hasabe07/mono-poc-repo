"use strict";
/**
 * Notification Service
 * Manages creation, storage, and retrieval of notifications
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationService = void 0;
const uuid_1 = require("uuid");
/**
 * NotificationService manages notifications with in-memory storage
 * Provides methods to send, retrieve, and mark notifications as read
 */
class NotificationService {
    constructor() {
        this.notifications = new Map();
    }
    /**
     * Sends a notification to a user
     * Generates an ID and timestamp if not provided
     */
    async sendNotification(notification) {
        const newNotification = {
            id: (0, uuid_1.v4)(),
            timestamp: new Date().toISOString(),
            ...notification,
        };
        this.notifications.set(newNotification.id, newNotification);
        return newNotification;
    }
    /**
     * Retrieves all notifications for a specific user
     */
    async getNotifications(userId) {
        return Array.from(this.notifications.values()).filter(notif => notif.recipient_id === userId);
    }
    /**
     * Marks a notification as read
     */
    async markAsRead(notificationId) {
        const notification = this.notifications.get(notificationId);
        if (notification) {
            notification.is_read = true;
        }
    }
    /**
     * Clears all notifications (useful for testing)
     */
    clear() {
        this.notifications.clear();
    }
    /**
     * Gets the total count of notifications
     */
    getNotificationCount() {
        return this.notifications.size;
    }
}
exports.NotificationService = NotificationService;
//# sourceMappingURL=NotificationService.js.map
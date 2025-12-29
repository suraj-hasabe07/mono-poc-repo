/**
 * Notification Service
 * Manages creation, storage, and retrieval of notifications
 */

import { Notification } from '../models/Notification';
import { v4 as uuidv4 } from 'uuid';

/**
 * NotificationService manages notifications with in-memory storage
 * Provides methods to send, retrieve, and mark notifications as read
 */
export class NotificationService {
  private notifications: Map<string, Notification> = new Map();

  /**
   * Sends a notification to a user
   * Generates an ID and timestamp if not provided
   */
  async sendNotification(
    notification: Omit<Notification, 'id' | 'timestamp'>
  ): Promise<Notification> {
    const newNotification: Notification = {
      id: uuidv4(),
      timestamp: new Date().toISOString(),
      ...notification,
    };

    this.notifications.set(newNotification.id, newNotification);
    return newNotification;
  }

  /**
   * Retrieves all notifications for a specific user
   */
  async getNotifications(userId: string): Promise<Notification[]> {
    return Array.from(this.notifications.values()).filter(
      notif => notif.recipient_id === userId
    );
  }

  /**
   * Marks a notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    const notification = this.notifications.get(notificationId);
    if (notification) {
      notification.is_read = true;
    }
  }

  /**
   * Clears all notifications (useful for testing)
   */
  clear(): void {
    this.notifications.clear();
  }

  /**
   * Gets the total count of notifications
   */
  getNotificationCount(): number {
    return this.notifications.size;
  }
}

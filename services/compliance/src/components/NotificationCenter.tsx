/**
 * NotificationCenter Component
 * Displays notifications in a notification center with unread indicators,
 * mark as read functionality, and real-time updates via polling
 */

import React, { useState, useEffect, useCallback } from 'react';
import { Notification } from '../models/Notification';

interface NotificationCenterProps {
  userId: string;
  pollingInterval?: number; // milliseconds, default 5000
  apiBaseUrl?: string; // default 'http://localhost:3000'
}

/**
 * NotificationCenter Component
 * Displays a list of notifications with unread indicators and mark as read functionality
 */
export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  userId,
  pollingInterval = 5000,
  apiBaseUrl = 'http://localhost:3000',
}) => {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedNotificationId, setExpandedNotificationId] = useState<string | null>(null);

  /**
   * Fetches notifications from the API
   */
  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `${apiBaseUrl}/notifications?user_id=${encodeURIComponent(userId)}`
      );

      if (!response.ok) {
        throw new Error(`Failed to fetch notifications: ${response.statusText}`);
      }

      const data = await response.json();
      setNotifications(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error occurred');
    } finally {
      setLoading(false);
    }
  }, [userId, apiBaseUrl]);

  /**
   * Marks a notification as read
   */
  const handleMarkAsRead = useCallback(
    async (notificationId: string) => {
      try {
        const response = await fetch(
          `${apiBaseUrl}/notifications/${notificationId}/read`,
          {
            method: 'PUT',
          }
        );

        if (!response.ok) {
          throw new Error(`Failed to mark notification as read: ${response.statusText}`);
        }

        // Update local state
        setNotifications((prevNotifications) =>
          prevNotifications.map((notif) =>
            notif.id === notificationId ? { ...notif, is_read: true } : notif
          )
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to mark as read');
      }
    },
    [apiBaseUrl]
  );

  /**
   * Toggles the expanded state of a notification
   */
  const handleToggleExpand = (notificationId: string) => {
    setExpandedNotificationId(
      expandedNotificationId === notificationId ? null : notificationId
    );
  };

  /**
   * Set up polling for real-time updates
   */
  useEffect(() => {
    // Fetch immediately on mount
    fetchNotifications();

    // Set up polling interval
    const interval = setInterval(fetchNotifications, pollingInterval);

    // Cleanup interval on unmount
    return () => clearInterval(interval);
  }, [fetchNotifications, pollingInterval]);

  /**
   * Calculate unread count
   */
  const unreadCount = notifications.filter((notif) => !notif.is_read).length;

  /**
   * Format timestamp for display
   */
  const formatTimestamp = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;

    return date.toLocaleDateString();
  };

  return (
    <div className="notification-center">
      {/* Header */}
      <div className="notification-center-header">
        <h2>Notifications</h2>
        {unreadCount > 0 && (
          <span className="unread-badge">{unreadCount}</span>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="notification-center-error">
          <p>{error}</p>
        </div>
      )}

      {/* Loading State */}
      {loading && notifications.length === 0 && (
        <div className="notification-center-loading">
          <p>Loading notifications...</p>
        </div>
      )}

      {/* Empty State */}
      {!loading && notifications.length === 0 && !error && (
        <div className="notification-center-empty">
          <p>No notifications yet</p>
        </div>
      )}

      {/* Notifications List */}
      {notifications.length > 0 && (
        <div className="notification-list">
          {notifications.map((notification) => (
            <div
              key={notification.id}
              className={`notification-item ${
                notification.is_read ? 'read' : 'unread'
              } ${expandedNotificationId === notification.id ? 'expanded' : ''}`}
            >
              {/* Notification Header */}
              <div
                className="notification-item-header"
                onClick={() => handleToggleExpand(notification.id)}
              >
                {/* Unread Indicator */}
                {!notification.is_read && (
                  <div className="unread-indicator"></div>
                )}

                {/* Notification Content */}
                <div className="notification-item-content">
                  <div className="notification-subject">{notification.subject}</div>
                  <div className="notification-meta">
                    <span className="notification-event-type">
                      {notification.event_type}
                    </span>
                    <span className="notification-timestamp">
                      {formatTimestamp(notification.timestamp)}
                    </span>
                  </div>
                </div>

                {/* Expand Icon */}
                <div className="notification-expand-icon">
                  {expandedNotificationId === notification.id ? '▼' : '▶'}
                </div>
              </div>

              {/* Expanded Details */}
              {expandedNotificationId === notification.id && (
                <div className="notification-item-details">
                  <div className="notification-body">{notification.body}</div>

                  {/* Mark as Read Button */}
                  {!notification.is_read && (
                    <button
                      className="mark-as-read-btn"
                      onClick={() => handleMarkAsRead(notification.id)}
                    >
                      Mark as Read
                    </button>
                  )}

                  {/* Additional Details */}
                  <div className="notification-additional-info">
                    <div className="info-row">
                      <span className="info-label">Audit Record ID:</span>
                      <span className="info-value">{notification.audit_record_id}</span>
                    </div>
                    <div className="info-row">
                      <span className="info-label">Timestamp:</span>
                      <span className="info-value">
                        {new Date(notification.timestamp).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;

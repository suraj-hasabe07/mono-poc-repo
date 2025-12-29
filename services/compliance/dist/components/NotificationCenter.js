"use strict";
/**
 * NotificationCenter Component
 * Displays notifications in a notification center with unread indicators,
 * mark as read functionality, and real-time updates via polling
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationCenter = void 0;
const react_1 = __importStar(require("react"));
/**
 * NotificationCenter Component
 * Displays a list of notifications with unread indicators and mark as read functionality
 */
const NotificationCenter = ({ userId, pollingInterval = 5000, apiBaseUrl = 'http://localhost:3000', }) => {
    const [notifications, setNotifications] = (0, react_1.useState)([]);
    const [loading, setLoading] = (0, react_1.useState)(false);
    const [error, setError] = (0, react_1.useState)(null);
    const [expandedNotificationId, setExpandedNotificationId] = (0, react_1.useState)(null);
    /**
     * Fetches notifications from the API
     */
    const fetchNotifications = (0, react_1.useCallback)(async () => {
        try {
            setLoading(true);
            setError(null);
            const response = await fetch(`${apiBaseUrl}/notifications?user_id=${encodeURIComponent(userId)}`);
            if (!response.ok) {
                throw new Error(`Failed to fetch notifications: ${response.statusText}`);
            }
            const data = await response.json();
            setNotifications(data);
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unknown error occurred');
        }
        finally {
            setLoading(false);
        }
    }, [userId, apiBaseUrl]);
    /**
     * Marks a notification as read
     */
    const handleMarkAsRead = (0, react_1.useCallback)(async (notificationId) => {
        try {
            const response = await fetch(`${apiBaseUrl}/notifications/${notificationId}/read`, {
                method: 'PUT',
            });
            if (!response.ok) {
                throw new Error(`Failed to mark notification as read: ${response.statusText}`);
            }
            // Update local state
            setNotifications((prevNotifications) => prevNotifications.map((notif) => notif.id === notificationId ? { ...notif, is_read: true } : notif));
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to mark as read');
        }
    }, [apiBaseUrl]);
    /**
     * Toggles the expanded state of a notification
     */
    const handleToggleExpand = (notificationId) => {
        setExpandedNotificationId(expandedNotificationId === notificationId ? null : notificationId);
    };
    /**
     * Set up polling for real-time updates
     */
    (0, react_1.useEffect)(() => {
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
    const formatTimestamp = (timestamp) => {
        const date = new Date(timestamp);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);
        if (diffMins < 1)
            return 'just now';
        if (diffMins < 60)
            return `${diffMins}m ago`;
        if (diffHours < 24)
            return `${diffHours}h ago`;
        if (diffDays < 7)
            return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };
    return (react_1.default.createElement("div", { className: "notification-center" },
        react_1.default.createElement("div", { className: "notification-center-header" },
            react_1.default.createElement("h2", null, "Notifications"),
            unreadCount > 0 && (react_1.default.createElement("span", { className: "unread-badge" }, unreadCount))),
        error && (react_1.default.createElement("div", { className: "notification-center-error" },
            react_1.default.createElement("p", null, error))),
        loading && notifications.length === 0 && (react_1.default.createElement("div", { className: "notification-center-loading" },
            react_1.default.createElement("p", null, "Loading notifications..."))),
        !loading && notifications.length === 0 && !error && (react_1.default.createElement("div", { className: "notification-center-empty" },
            react_1.default.createElement("p", null, "No notifications yet"))),
        notifications.length > 0 && (react_1.default.createElement("div", { className: "notification-list" }, notifications.map((notification) => (react_1.default.createElement("div", { key: notification.id, className: `notification-item ${notification.is_read ? 'read' : 'unread'} ${expandedNotificationId === notification.id ? 'expanded' : ''}` },
            react_1.default.createElement("div", { className: "notification-item-header", onClick: () => handleToggleExpand(notification.id) },
                !notification.is_read && (react_1.default.createElement("div", { className: "unread-indicator" })),
                react_1.default.createElement("div", { className: "notification-item-content" },
                    react_1.default.createElement("div", { className: "notification-subject" }, notification.subject),
                    react_1.default.createElement("div", { className: "notification-meta" },
                        react_1.default.createElement("span", { className: "notification-event-type" }, notification.event_type),
                        react_1.default.createElement("span", { className: "notification-timestamp" }, formatTimestamp(notification.timestamp)))),
                react_1.default.createElement("div", { className: "notification-expand-icon" }, expandedNotificationId === notification.id ? '▼' : '▶')),
            expandedNotificationId === notification.id && (react_1.default.createElement("div", { className: "notification-item-details" },
                react_1.default.createElement("div", { className: "notification-body" }, notification.body),
                !notification.is_read && (react_1.default.createElement("button", { className: "mark-as-read-btn", onClick: () => handleMarkAsRead(notification.id) }, "Mark as Read")),
                react_1.default.createElement("div", { className: "notification-additional-info" },
                    react_1.default.createElement("div", { className: "info-row" },
                        react_1.default.createElement("span", { className: "info-label" }, "Audit Record ID:"),
                        react_1.default.createElement("span", { className: "info-value" }, notification.audit_record_id)),
                    react_1.default.createElement("div", { className: "info-row" },
                        react_1.default.createElement("span", { className: "info-label" }, "Timestamp:"),
                        react_1.default.createElement("span", { className: "info-value" }, new Date(notification.timestamp).toLocaleString()))))))))))));
};
exports.NotificationCenter = NotificationCenter;
exports.default = exports.NotificationCenter;
//# sourceMappingURL=NotificationCenter.js.map
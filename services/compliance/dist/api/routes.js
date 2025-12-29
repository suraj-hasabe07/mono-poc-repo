"use strict";
/**
 * API Routes for Instance Management
 * Implements endpoints for creating, updating, retrieving instances and audit logs
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createRoutes = createRoutes;
const express_1 = require("express");
const BusinessObject_1 = require("../models/BusinessObject");
const uuid_1 = require("uuid");
function createRoutes(instanceHandler, auditLogService, notificationService) {
    const router = (0, express_1.Router)();
    /**
     * POST /instance
     * Creates a new instance and triggers audit logging
     * Request body: BusinessObject (without id, created_at, updated_at)
     * Response: Created BusinessObject with id and timestamps
     */
    router.post('/instance', async (req, res) => {
        try {
            const { name, base_price, base_currency, pricing_rules } = req.body;
            // Validate required fields
            if (!name || base_price === undefined || !base_currency || !pricing_rules) {
                return res.status(400).json({
                    error: 'Missing required fields: name, base_price, base_currency, pricing_rules',
                });
            }
            // Create new instance
            const newInstance = {
                id: (0, uuid_1.v4)(),
                name,
                base_price,
                base_currency,
                pricing_rules,
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
            };
            // Validate the instance
            if (!(0, BusinessObject_1.validateBusinessObject)(newInstance)) {
                return res.status(400).json({
                    error: 'Invalid BusinessObject structure',
                });
            }
            // Create instance with audit logging
            const createdInstance = await instanceHandler.createInstance(newInstance);
            res.status(201).json(createdInstance);
        }
        catch (error) {
            res.status(500).json({
                error: error.message || 'Failed to create instance',
            });
        }
    });
    /**
     * PUT /instance/:id
     * Updates an instance with audit logging
     * Request body: Partial<BusinessObject> (fields to update)
     * Response: Updated BusinessObject
     */
    router.put('/instance/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const { updates, user_id } = req.body;
            // Validate required fields
            if (!updates || !user_id) {
                return res.status(400).json({
                    error: 'Missing required fields: updates, user_id',
                });
            }
            // Update instance with audit logging
            const updatedInstance = await instanceHandler.updateInstance({
                id,
                updates,
                user_id,
            });
            res.status(200).json(updatedInstance);
        }
        catch (error) {
            if (error.message.includes('not found')) {
                return res.status(404).json({
                    error: error.message,
                });
            }
            res.status(500).json({
                error: error.message || 'Failed to update instance',
            });
        }
    });
    /**
     * GET /instance/:id
     * Retrieves an instance by ID
     * Response: BusinessObject or 404 if not found
     */
    router.get('/instance/:id', async (req, res) => {
        try {
            const { id } = req.params;
            const instance = await instanceHandler.getInstance(id);
            if (!instance) {
                return res.status(404).json({
                    error: `Instance with id ${id} not found`,
                });
            }
            res.status(200).json(instance);
        }
        catch (error) {
            res.status(500).json({
                error: error.message || 'Failed to retrieve instance',
            });
        }
    });
    /**
     * GET /audit-log
     * Queries audit records with optional filters
     * Query parameters:
     *   - object_id: Filter by object ID
     *   - action_type: Filter by action type (CREATE, UPDATE, DELETE)
     *   - start_date: Filter by start date (ISO8601)
     *   - end_date: Filter by end date (ISO8601)
     * Response: Array of AuditRecords in chronological order
     */
    router.get('/audit-log', async (req, res) => {
        try {
            const { object_id, action_type, start_date, end_date } = req.query;
            const filters = {
                object_id: object_id,
                action_type: action_type,
                start_date: start_date,
                end_date: end_date,
            };
            const auditRecords = await auditLogService.queryAuditLog(filters);
            res.status(200).json(auditRecords);
        }
        catch (error) {
            res.status(500).json({
                error: error.message || 'Failed to query audit log',
            });
        }
    });
    /**
     * GET /notifications
     * Retrieves user notifications
     * Query parameters:
     *   - user_id: User ID to retrieve notifications for (required)
     * Response: Array of Notifications for the user
     */
    router.get('/notifications', async (req, res) => {
        try {
            const { user_id } = req.query;
            // Validate required parameter
            if (!user_id) {
                return res.status(400).json({
                    error: 'Missing required query parameter: user_id',
                });
            }
            const notifications = await notificationService.getNotifications(user_id);
            res.status(200).json(notifications);
        }
        catch (error) {
            res.status(500).json({
                error: error.message || 'Failed to retrieve notifications',
            });
        }
    });
    /**
     * PUT /notifications/:id/read
     * Marks a notification as read
     * Response: Success message
     */
    router.put('/notifications/:id/read', async (req, res) => {
        try {
            const { id } = req.params;
            await notificationService.markAsRead(id);
            res.status(200).json({
                message: 'Notification marked as read',
            });
        }
        catch (error) {
            res.status(500).json({
                error: error.message || 'Failed to mark notification as read',
            });
        }
    });
    return router;
}
//# sourceMappingURL=routes.js.map
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.usersRouter = void 0;
const express_1 = require("express");
const logger_1 = require("../utils/logger");
const router = (0, express_1.Router)();
exports.usersRouter = router;
// GET /users - Protected endpoint (ADMIN only)
router.get('/', async (req, res) => {
    try {
        logger_1.logger.info('Users endpoint accessed');
        // For now, return placeholder data
        // JWT validation and RBAC will be implemented in task 4
        const mockUsers = [
            {
                id: 'user-1',
                username: 'admin',
                role: 'ADMIN'
            },
            {
                id: 'user-2',
                username: 'user1',
                role: 'USER'
            }
        ];
        const response = {
            users: mockUsers
        };
        logger_1.logger.info('Users data retrieved successfully');
        res.status(200).json(response);
    }
    catch (error) {
        logger_1.logger.error('Users endpoint error:', error);
        const errorResponse = {
            error: 'INTERNAL_SERVER_ERROR',
            message: 'Users service error',
            statusCode: 500
        };
        res.status(500).json(errorResponse);
    }
});
//# sourceMappingURL=users.js.map
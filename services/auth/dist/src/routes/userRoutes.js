"use strict";
/**
 * User CRUD API routes
 * Implements all /users endpoints with ADMIN-only access control
 * Following SPEC-D1 compliance with auth-spec.yaml
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.createUserRouter = exports.userRouter = void 0;
const express_1 = require("express");
const UserController_1 = require("../controllers/UserController");
const UserService_1 = require("../services/UserService");
const InMemoryUserRepository_1 = require("../repositories/InMemoryUserRepository");
const InMemoryUserDatabase_1 = require("../database/InMemoryUserDatabase");
const userAuth_1 = require("../middleware/userAuth");
/**
 * Create user router with all CRUD endpoints
 */
const createUserRouter = () => {
    const router = (0, express_1.Router)();
    // Initialize dependencies
    const database = new InMemoryUserDatabase_1.InMemoryUserDatabase();
    const repository = new InMemoryUserRepository_1.InMemoryUserRepository(database);
    const service = new UserService_1.UserService(repository);
    const controller = new UserController_1.UserController(service);
    // POST /users - Create new user
    // Requires: ADMIN or MANAGER role (business rules will handle ADMIN creation restrictions)
    // Valid JSON body with username, role, status (optional)
    router.post('/', userAuth_1.authenticateForWrite, async (req, res) => {
        await controller.createUser(req, res);
    });
    // GET /users - List all users with pagination within same tenant
    // Requires: ADMIN, MANAGER, or EMPLOYEE role (tenant-scoped)
    // Query parameters: page (default: 1), limit (default: 20, max: 100), status (optional filter)
    router.get('/', userAuth_1.authenticateForRead, async (req, res) => {
        await controller.getAllUsers(req, res);
    });
    // GET /users/:id - Get specific user by ID within same tenant
    // Requires: ADMIN, MANAGER, or EMPLOYEE role (tenant-scoped)
    router.get('/:id', userAuth_1.authenticateForRead, async (req, res) => {
        await controller.getUserById(req, res);
    });
    // PUT /users/:id - Update user within same tenant
    // Requires: ADMIN or MANAGER role (business rules will handle role restrictions)
    // Valid user ID parameter, valid JSON body
    // Note: id and client_id fields are immutable and cannot be updated
    router.put('/:id', userAuth_1.authenticateForWrite, async (req, res) => {
        await controller.updateUser(req, res);
    });
    // DELETE /users/:id - Delete user within same tenant (sets status to DELETED)
    // Requires: ADMIN or MANAGER role (business rules will handle self-deletion and role restrictions)
    router.delete('/:id', userAuth_1.authenticateForWrite, async (req, res) => {
        await controller.deleteUser(req, res);
    });
    return router;
};
exports.createUserRouter = createUserRouter;
// Export the configured router
exports.userRouter = createUserRouter();
//# sourceMappingURL=userRoutes.js.map
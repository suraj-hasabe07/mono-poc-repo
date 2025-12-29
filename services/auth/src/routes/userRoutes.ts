/**
 * User CRUD API routes
 * Implements all /users endpoints with ADMIN-only access control
 * Following SPEC-D1 compliance with auth-spec.yaml
 */

import { Router, Response } from 'express';
import { UserController } from '../controllers/UserController';
import { AuthenticatedRequest } from '../middleware/auth';
import { authenticateForRead, authenticateForWrite } from '../middleware/userAuth';
import { DatabaseSingleton } from '../database/DatabaseSingleton';

/**
 * Create user router with all CRUD endpoints
 */
const createUserRouter = (): Router => {
  const router = Router();

  // Use singleton to ensure shared database instance
  const dbSingleton = DatabaseSingleton.getInstance();
  const service = dbSingleton.getUserService();
  const controller = new UserController(service);

  // POST /users - Create new user
  // Requires: ADMIN or MANAGER role (business rules will handle ADMIN creation restrictions)
  // Valid JSON body with username, role, status (optional)
  router.post('/', authenticateForWrite, async (req: AuthenticatedRequest, res: Response) => {
    await controller.createUser(req, res);
  });

  // GET /users - List all users with pagination within same tenant
  // Requires: ADMIN, MANAGER, or EMPLOYEE role (tenant-scoped)
  // Query parameters: page (default: 1), limit (default: 20, max: 100), status (optional filter)
  router.get('/', authenticateForRead, async (req: AuthenticatedRequest, res: Response) => {
    await controller.getAllUsers(req, res);
  });

  // GET /users/:id - Get specific user by ID within same tenant
  // Requires: ADMIN, MANAGER, or EMPLOYEE role (tenant-scoped)
  router.get('/:id', authenticateForRead, async (req: AuthenticatedRequest, res: Response) => {
    await controller.getUserById(req, res);
  });

  // PUT /users/:id - Update user within same tenant
  // Requires: ADMIN or MANAGER role (business rules will handle role restrictions)
  // Valid user ID parameter, valid JSON body
  // Note: id and client_id fields are immutable and cannot be updated
  router.put('/:id', authenticateForWrite, async (req: AuthenticatedRequest, res: Response) => {
    await controller.updateUser(req, res);
  });

  // DELETE /users/:id - Delete user within same tenant (sets status to DELETED)
  // Requires: ADMIN or MANAGER role (business rules will handle self-deletion and role restrictions)
  router.delete('/:id', authenticateForWrite, async (req: AuthenticatedRequest, res: Response) => {
    await controller.deleteUser(req, res);
  });

  return router;
};

// Export the configured router
export const userRouter = createUserRouter();

// Export factory function for testing
export { createUserRouter };
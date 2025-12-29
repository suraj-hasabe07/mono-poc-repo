/**
 * User CRUD API routes
 * Implements all /users endpoints with ADMIN-only access control
 * Following SPEC-D1 compliance with auth-spec.yaml
 */
import { Router } from 'express';
/**
 * Create user router with all CRUD endpoints
 */
declare const createUserRouter: () => Router;
export declare const userRouter: Router;
export { createUserRouter };
//# sourceMappingURL=userRoutes.d.ts.map
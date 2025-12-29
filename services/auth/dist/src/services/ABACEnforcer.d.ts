/**
 * ABAC (Attribute-Based Access Control) Enforcer
 * Implements tenant isolation using client_id for secure multi-tenant access control
 */
import { ABACContext, UserRole } from '../models/User';
/**
 * ABAC Enforcer class for tenant isolation and access control
 */
export declare class ABACEnforcer {
    /**
     * Enforce tenant-based access control
     * Users can only access resources within their own tenant (client_id)
     *
     * @param context ABAC context with user and target information
     * @param operation Operation being performed
     * @returns true if access is allowed
     * @throws TenantAccessDeniedError if cross-tenant access is attempted
     */
    enforceAccess(context: ABACContext, operation: string): boolean;
    /**
     * Check if user role has permission for the operation
     *
     * @param role User role
     * @param operation Operation being performed
     * @returns true if role has permission
     * @throws AuthorizationError if role lacks permission
     */
    private checkRolePermissions;
    /**
     * Validate tenant access for a specific resource
     *
     * @param userClientId User's client_id (tenant)
     * @param resourceClientId Resource's client_id (tenant)
     * @returns true if access is allowed
     * @throws TenantAccessDeniedError if cross-tenant access is attempted
     */
    validateTenantAccess(userClientId: string, resourceClientId: string): boolean;
    /**
     * Create ABAC context from user information and target resource
     *
     * @param userId User ID making the request
     * @param userRole User role
     * @param clientId User's client_id (tenant)
     * @param targetUserId Optional target user ID
     * @param targetClientId Optional target client_id
     * @returns ABAC context for enforcement
     */
    createContext(userId: string, userRole: UserRole, clientId: string, targetUserId?: string, targetClientId?: string): ABACContext;
}
//# sourceMappingURL=ABACEnforcer.d.ts.map
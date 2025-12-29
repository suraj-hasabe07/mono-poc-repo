/**
 * ABAC (Attribute-Based Access Control) Enforcer
 * Implements tenant isolation using client_id for secure multi-tenant access control
 */

import { ABACContext, UserRole } from '../models/User';
import { TenantAccessDeniedError, AuthorizationError } from '../types/errors';

/**
 * ABAC Enforcer class for tenant isolation and access control
 */
export class ABACEnforcer {
  /**
   * Enforce tenant-based access control
   * Users can only access resources within their own tenant (client_id)
   * 
   * @param context ABAC context with user and target information
   * @param operation Operation being performed
   * @returns true if access is allowed
   * @throws TenantAccessDeniedError if cross-tenant access is attempted
   */
  enforceAccess(context: ABACContext, operation: string): boolean {
    // Verify same tenant access for operations involving target resources
    if (context.targetClientId && context.clientId !== context.targetClientId) {
      throw new TenantAccessDeniedError(
        'Cross-tenant access denied',
        `User in tenant '${context.clientId}' cannot access resources in tenant '${context.targetClientId}'`
      );
    }
    
    // Apply role-based rules within tenant
    return this.checkRolePermissions(context.userRole, operation);
  }

  /**
   * Check if user role has permission for the operation
   * 
   * @param role User role
   * @param operation Operation being performed
   * @returns true if role has permission
   * @throws AuthorizationError if role lacks permission
   */
  private checkRolePermissions(role: UserRole, operation: string): boolean {
    switch (role) {
      case UserRole.ADMIN:
        // ADMIN has full access within their tenant
        return true;
        
      case UserRole.MANAGER:
        // MANAGER has read access and limited write access within tenant
        if (operation === 'read' || operation === 'list') {
          return true;
        }
        // MANAGER can create/update EMPLOYEE users but not ADMIN users
        if (operation === 'create' || operation === 'update') {
          return true; // Business rules will handle ADMIN creation restriction
        }
        if (operation === 'delete') {
          return true; // Business rules will handle deletion restrictions
        }
        throw new AuthorizationError(
          'Insufficient permissions to access this resource',
          `MANAGER role cannot perform '${operation}' operation`
        );
        
      case UserRole.EMPLOYEE:
        // EMPLOYEE has read-only access within tenant
        if (operation === 'read' || operation === 'list') {
          return true;
        }
        throw new AuthorizationError(
          'Insufficient permissions to access this resource',
          `EMPLOYEE role cannot perform '${operation}' operation. EMPLOYEE users have read-only access.`
        );
        
      default:
        throw new AuthorizationError(
          'Invalid user role',
          `Unknown role: ${role}`
        );
    }
  }

  /**
   * Validate tenant access for a specific resource
   * 
   * @param userClientId User's client_id (tenant)
   * @param resourceClientId Resource's client_id (tenant)
   * @returns true if access is allowed
   * @throws TenantAccessDeniedError if cross-tenant access is attempted
   */
  validateTenantAccess(userClientId: string, resourceClientId: string): boolean {
    if (userClientId !== resourceClientId) {
      throw new TenantAccessDeniedError(
        'Cross-tenant access denied',
        `User in tenant '${userClientId}' cannot access resources in tenant '${resourceClientId}'`
      );
    }
    return true;
  }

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
  createContext(
    userId: string,
    userRole: UserRole,
    clientId: string,
    targetUserId?: string,
    targetClientId?: string
  ): ABACContext {
    const context: ABACContext = {
      userId,
      userRole,
      clientId
    };
    
    if (targetUserId !== undefined) {
      context.targetUserId = targetUserId;
    }
    
    if (targetClientId !== undefined) {
      context.targetClientId = targetClientId;
    }
    
    return context;
  }
}
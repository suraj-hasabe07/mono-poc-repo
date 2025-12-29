# User CRUD API Design Document

## Overview

This design document outlines the implementation of a complete User CRUD API within the existing Auth Service, following the SPEC-D1 (Specification-Driven Development) mandate. The system provides secure user management capabilities with Attribute-Based Access Control (ABAC) using client_id for tenant isolation, user lifecycle state machine management, and comprehensive business rule enforcement.

The implementation is fully integrated into the existing Auth Service codebase, with all development strictly following the finalized auth-spec.yaml OpenAPI contract. The system enforces both role-based and attribute-based access control, ensuring users can only access resources within their own tenant, while maintaining proper user lifecycle transitions and business rule compliance.

## Architecture

### High-Level Architecture

The User CRUD API will be implemented as an extension to the existing Auth Service using a layered architecture:

```
┌─────────────────────────────────────────┐
│           API Gateway/Router            │
├─────────────────────────────────────────┤
│         JWT Authentication              │
│         Middleware Layer                │
├─────────────────────────────────────────┤
│         ABAC Enforcement Layer          │
│    (Tenant Isolation via client_id)    │
├─────────────────────────────────────────┤
│         User CRUD Controllers           │
├─────────────────────────────────────────┤
│         Business Logic Layer            │
│  (Role Validation, Lifecycle, Rules)   │
├─────────────────────────────────────────┤
│      User Lifecycle State Machine      │
│   (ACTIVE ↔ INACTIVE → DELETED)        │
├─────────────────────────────────────────┤
│         Data Access Layer               │
│   (Tenant-Aware Repository Pattern)    │
├─────────────────────────────────────────┤
│         Mock Database                   │
│    (In-Memory Storage with Indexing)   │
└─────────────────────────────────────────┘
```

### Integration with Existing Auth Service

The User CRUD API will be seamlessly integrated into the existing Auth Service by:

1. **Extending the existing router** with new `/users` endpoints
2. **Reusing existing JWT authentication middleware** for token validation
3. **Leveraging existing role-based access control mechanisms** with ADMIN-only restrictions
4. **Following existing error handling patterns** and response formats
5. **Maintaining consistency** with existing API design patterns and conventions

### SPEC-D1 Compliance Architecture

The implementation will strictly follow SPEC-D1 principles as mandated in Requirement 9:

1. **Contract-First Development**: All endpoints, schemas, and behaviors defined in auth-spec.yaml before implementation (Requirements 1.1-1.5, 9.2)
2. **Specification Validation**: Contract testing ensures 100% compliance with OpenAPI specification (Requirement 9.7)
3. **No Implementation Deviation**: All code must conform exactly to the specification (Requirement 9.3)
4. **Automated Compliance Checking**: Continuous validation through Dredd or Newman testing (Requirements 4.1-4.7)

### OpenAPI Specification Requirements

As specified in Requirement 1, the auth-spec.yaml file must be comprehensively updated before any implementation begins:

**Required Schema Definitions (Requirement 1.1):**
- Complete User_Model schema with id, username, role, client_id, and status fields
- Proper data types, constraints, and validation rules for all fields
- Enum definitions for UserRole and UserStatus with lifecycle constraints

**Endpoint Specifications (Requirement 1.2):**
- Request and response schemas for all CRUD operations at /users path
- Path parameters, query parameters, and request body definitions
- HTTP method specifications and operation IDs with ABAC considerations

**Validation Rules (Requirement 1.3):**
- Field constraints (length, format, pattern)
- Required vs optional properties
- Data type specifications and format validations
- Business rule validation specifications

**Security Requirements (Requirement 1.4):**
- JWT authentication requirements for all protected endpoints
- Security scheme definitions with ABAC enforcement
- Role-based and attribute-based access control specifications

**Error Response Schemas (Requirement 1.5):**
- Standardized error response format
- Specific error codes for validation failures, business rule violations, and state transition errors
- Authorization and tenant access error response definitions

### Attribute-Based Access Control (ABAC) Design

The system implements ABAC using client_id for tenant isolation as specified in Requirement 10:

**Tenant Isolation Architecture:**
```typescript
interface ABACContext {
  userId: string;
  userRole: UserRole;
  clientId: string;  // Tenant identifier
  targetUserId?: string;
  targetClientId?: string;
}

class ABACEnforcer {
  enforceAccess(context: ABACContext, operation: string): boolean {
    // Verify same tenant access
    if (context.targetClientId && context.clientId !== context.targetClientId) {
      return false;
    }
    
    // Apply role-based rules within tenant
    return this.checkRolePermissions(context.userRole, operation);
  }
}
```

**Tenant-Based Access Rules:**
- **Cross-Tenant Prevention**: Users cannot access resources from different client_id values
- **Automatic Tenant Assignment**: New users inherit creator's client_id
- **Tenant-Scoped Queries**: All database queries filtered by client_id
- **Information Disclosure Prevention**: 404 responses for cross-tenant access attempts

### User Lifecycle State Machine Design

The system implements a formal state machine for user status as specified in Requirement 11:

**State Definitions:**
- **ACTIVE**: User can perform all authorized operations
- **INACTIVE**: User is temporarily disabled but can be reactivated
- **DELETED**: Terminal state, no further transitions allowed

**State Transition Rules:**
```typescript
enum UserStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE', 
  DELETED = 'DELETED'
}

class UserLifecycleManager {
  private validTransitions: Map<UserStatus, UserStatus[]> = new Map([
    [UserStatus.ACTIVE, [UserStatus.INACTIVE, UserStatus.DELETED]],
    [UserStatus.INACTIVE, [UserStatus.ACTIVE, UserStatus.DELETED]],
    [UserStatus.DELETED, []] // Terminal state - no transitions allowed
  ]);

  validateTransition(currentStatus: UserStatus, newStatus: UserStatus): boolean {
    const allowedTransitions = this.validTransitions.get(currentStatus) || [];
    return allowedTransitions.includes(newStatus);
  }
}
```

**Lifecycle Enforcement:**
- **Creation**: New users default to ACTIVE status
- **Validation**: All status changes validated against state machine
- **Terminal State**: DELETED users cannot be modified
- **Error Handling**: Invalid transitions return 409 Conflict or 422 Unprocessable Entity

### Business Rules Engine Design

The system enforces comprehensive business rules as specified in Requirement 12:

**Rule Categories:**
1. **Self-Management Rules**: ADMIN cannot delete own account
2. **Role Hierarchy Rules**: MANAGER cannot create/promote to ADMIN
3. **Permission Rules**: EMPLOYEE has read-only access
4. **Immutability Rules**: id and client_id cannot be modified

**Business Rules Implementation:**
```typescript
class BusinessRulesEngine {
  validateUserCreation(creator: User, newUserData: CreateUserRequest): ValidationResult {
    // Rule: MANAGER cannot create ADMIN users
    if (creator.role === 'MANAGER' && newUserData.role === 'ADMIN') {
      return {
        isValid: false,
        error: new BusinessRuleViolationError('MANAGER users cannot create ADMIN users')
      };
    }
    
    return { isValid: true };
  }

  validateUserDeletion(requestor: User, targetUser: User): ValidationResult {
    // Rule: ADMIN cannot delete their own account
    if (requestor.id === targetUser.id && requestor.role === 'ADMIN') {
      return {
        isValid: false,
        error: new SelfDeletionForbiddenError('ADMIN users cannot delete their own account')
      };
    }
    
    return { isValid: true };
  }
}
```

**Error Code Mapping:**
- **403 Forbidden**: Insufficient role permissions
- **422 Unprocessable Entity**: Business rule violations
- **409 Conflict**: State transition violations or duplicate resources

## Components and Interfaces

### Core Components

#### 1. User Model
```typescript
interface User {
  id: string;           // Auto-generated UUID
  username: string;     // Unique identifier
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  client_id: string;    // Tenant identifier for ABAC enforcement
  status: 'ACTIVE' | 'INACTIVE' | 'DELETED';  // Lifecycle state machine
  created_at: Date;     // Creation timestamp
  updated_at: Date;     // Last modification timestamp
}
```

#### 2. User Controller
Handles HTTP requests and responses for all CRUD operations with ABAC and business rule enforcement:
- `POST /users` - Create new user (with role restrictions and tenant inheritance)
- `GET /users` - List users within same tenant with pagination and status filtering
- `GET /users/{id}` - Get specific user within same tenant
- `PUT /users/{id}` - Update user (with lifecycle validation and business rules)
- `DELETE /users/{id}` - Delete user (sets status to DELETED with self-deletion prevention)

#### 3. User Service
Contains business logic for:
- User validation and data integrity
- ABAC tenant isolation enforcement
- User lifecycle state machine management
- Business rules validation (self-deletion, role restrictions)
- Client ID assignment and inheritance logic
- Role-based operation authorization within tenants
- Data transformation and sanitization

#### 4. User Repository
Manages data persistence with tenant-aware in-memory storage:
- Tenant-scoped CRUD operations on mock database
- Data consistency and integrity with lifecycle constraints
- Query operations with client_id filtering, status filtering, and pagination
- Cross-tenant access prevention at data layer

#### 5. Authentication and Authorization Middleware
Validates JWT tokens and enforces ABAC with role-based permissions:
- Token signature verification
- Token expiration validation
- Role and client_id extraction for ABAC context
- Tenant isolation enforcement
- Role-based permission validation within tenants
- Business rule enforcement (self-deletion prevention, role restrictions)
- Security error response generation with appropriate error codes

### Interface Definitions

#### HTTP Request/Response Interfaces

**Create User Request:**
```json
{
  "username": "string",
  "role": "ADMIN|MANAGER|EMPLOYEE",
  "status": "ACTIVE|INACTIVE"
}
```
Note: DELETED status cannot be set during creation. MANAGER users cannot create ADMIN users.

**User Response:**
```json
{
  "id": "string",
  "username": "string", 
  "role": "ADMIN|MANAGER|EMPLOYEE",
  "client_id": "string",
  "status": "ACTIVE|INACTIVE|DELETED",
  "created_at": "2023-12-10T10:30:00Z",
  "updated_at": "2023-12-10T15:45:00Z"
}
```

**Error Response:**
```json
{
  "error": {
    "code": "VALIDATION_ERROR|AUTHENTICATION_ERROR|AUTHORIZATION_ERROR|USER_NOT_FOUND|DUPLICATE_USERNAME|BUSINESS_RULE_VIOLATION|INVALID_STATE_TRANSITION|TENANT_ACCESS_DENIED|SELF_DELETION_FORBIDDEN|ROLE_CREATION_FORBIDDEN|GENERIC_ERROR",
    "message": "Human-readable error description",
    "details": "Additional context or validation details"
  }
}
```

#### Internal Service Interfaces

**User Service Interface:**
```typescript
interface UserService {
  createUser(userData: CreateUserRequest, creatorContext: ABACContext): Promise<User>;
  getUserById(id: string, requestorContext: ABACContext): Promise<User | null>;
  getAllUsers(pagination: PaginationParams, requestorContext: ABACContext, statusFilter?: UserStatus): Promise<UserListResponse>;
  updateUser(id: string, userData: UpdateUserRequest, requestorContext: ABACContext): Promise<User>;
  deleteUser(id: string, requestorContext: ABACContext): Promise<void>;
  validateUserData(userData: any): ValidationResult;
  validateBusinessRules(operation: string, requestor: User, target?: User): ValidationResult;
  validateLifecycleTransition(currentStatus: UserStatus, newStatus: UserStatus): ValidationResult;
  generateClientId(role: string, creatorClientId: string): string;
}
```

**User Repository Interface:**
```typescript
interface UserRepository {
  save(user: User): Promise<User>;
  findById(id: string, clientId: string): Promise<User | null>;
  findAll(clientId: string, offset: number, limit: number, statusFilter?: UserStatus): Promise<User[]>;
  update(id: string, user: Partial<User>, clientId: string): Promise<User>;
  delete(id: string, clientId: string): Promise<boolean>;
  findByUsername(username: string, clientId: string): Promise<User | null>;
  count(clientId: string, statusFilter?: UserStatus): Promise<number>;
  findByClientId(clientId: string): Promise<User[]>;
}
```

## Data Models

### User Entity Model

The User entity represents the core data structure for user management:

```typescript
class User {
  id: string;           // UUID v4 format, auto-generated
  username: string;     // 3-50 characters, alphanumeric + underscore
  role: UserRole;       // Enum: ADMIN, MANAGER, EMPLOYEE
  client_id: string;    // Tenant identifier for ABAC enforcement
  status: UserStatus;   // Lifecycle state: ACTIVE, INACTIVE, DELETED
  created_at: Date;     // Auto-generated timestamp
  updated_at: Date;     // Auto-updated timestamp
}

enum UserRole {
  ADMIN = 'ADMIN',      // Full access within tenant, cannot delete self
  MANAGER = 'MANAGER',  // Limited access, cannot create ADMIN
  EMPLOYEE = 'EMPLOYEE' // Read-only access within tenant
}

enum UserStatus {
  ACTIVE = 'ACTIVE',     // User is active and operational
  INACTIVE = 'INACTIVE', // User is temporarily disabled
  DELETED = 'DELETED'    // User is permanently deleted (terminal state)
}
```

### Request/Response Models

#### Create User Request Model
```typescript
interface CreateUserRequest {
  username: string;     // Required, unique within tenant
  role: UserRole;       // Required, subject to business rules
  status?: UserStatus;  // Optional, defaults to ACTIVE (cannot be DELETED)
}

// Business Rules for Creation:
// - MANAGER cannot create ADMIN users
// - New users inherit creator's client_id
// - Status cannot be set to DELETED during creation
```

#### Update User Request Model
```typescript
interface UpdateUserRequest {
  username?: string;    // Optional, must remain unique within tenant
  role?: UserRole;      // Optional, subject to business rules
  status?: UserStatus;  // Optional, subject to lifecycle state machine
  // Note: id and client_id are immutable
}

// Business Rules for Updates:
// - MANAGER cannot promote users to ADMIN
// - Status transitions must follow lifecycle: ACTIVE ↔ INACTIVE → DELETED
// - DELETED is terminal state (no transitions allowed from DELETED)
// - Users can only update users within same tenant
```

#### User List Response Model
```typescript
interface UserListResponse {
  users: User[];        // Only users within same tenant (client_id)
  pagination: {
    total: number;      // Total count within tenant and status filter
    page: number;
    limit: number;
    totalPages: number;
  };
}

// ABAC Enforcement:
// - Only returns users with same client_id as requestor
// - Supports optional status filtering
// - Pagination counts are tenant-scoped
```

### Validation Rules

#### User Data Validation
- **username**: Required, 3-50 characters, alphanumeric + underscore, unique within tenant
- **role**: Required, must be one of: ADMIN, MANAGER, EMPLOYEE (subject to business rules)
- **status**: Optional on create (defaults to ACTIVE), must be one of: ACTIVE, INACTIVE, DELETED (subject to lifecycle rules)
- **id**: Auto-generated UUID, immutable after creation
- **client_id**: Auto-assigned from creator's tenant, immutable after creation

#### Business Rules
- **Tenant Isolation**: Users can only access resources within their own client_id (tenant)
- **Client ID Inheritance**: New users inherit creator's client_id automatically
- **Username Uniqueness**: Must be unique within tenant (not globally unique)
- **Role Creation Restrictions**: MANAGER cannot create ADMIN users
- **Role Update Restrictions**: MANAGER cannot promote users to ADMIN
- **Self-Deletion Prevention**: ADMIN users cannot delete their own account
- **Status Lifecycle**: Must follow state machine ACTIVE ↔ INACTIVE → DELETED
- **Terminal State**: DELETED users cannot be modified or transitioned

#### Client ID Logic Implementation

As mandated by Requirements 2.1 and 2.2, the system must implement Client_ID_Logic to automatically assign client_id values during user creation:

```typescript
class ClientIdManager {
  // For ABAC enforcement, client_id represents tenant, not individual user
  inheritClientId(creatorClientId: string): string {
    // New users inherit creator's tenant
    return creatorClientId;
  }
  
  // Legacy method for backward compatibility
  generateClientId(role: UserRole, creatorClientId: string): string {
    // In ABAC model, all users in same tenant share client_id
    return creatorClientId;
  }
  
  validateTenantAccess(requestorClientId: string, targetClientId: string): boolean {
    return requestorClientId === targetClientId;
  }
}
```

**Client ID Business Rules (ABAC Model):**
- **Tenant Identifier**: client_id represents tenant, not individual user
- **Inheritance**: New users inherit creator's client_id (tenant)
- **Immutability**: Once assigned, client_id cannot be modified
- **Access Control**: Users can only access resources within same client_id
- **Cross-Tenant Prevention**: Different client_id values are isolated

### In-Memory Database Schema

The mock database maintains users in memory with tenant-aware indexing:

```typescript
class InMemoryUserDatabase {
  private users: Map<string, User> = new Map(); // id -> User
  private tenantIndex: Map<string, Set<string>> = new Map(); // client_id -> Set<user_id>
  private usernameIndex: Map<string, string> = new Map(); // "client_id:username" -> id
  
  // Tenant-scoped CRUD operations
  // Multi-level indexing for performance
  // ABAC enforcement at data layer
  // Lifecycle state validation
  // Cross-tenant access prevention
  
  findByTenant(clientId: string): User[] {
    const userIds = this.tenantIndex.get(clientId) || new Set();
    return Array.from(userIds).map(id => this.users.get(id)).filter(Boolean);
  }
  
  isUsernameUniqueInTenant(username: string, clientId: string): boolean {
    const key = `${clientId}:${username}`;
    return !this.usernameIndex.has(key);
  }
}
```
## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

Based on the prework analysis, the following correctness properties have been identified to ensure the User CRUD API behaves correctly across all valid inputs and scenarios:

### Property Reflection

After reviewing all testable properties from the prework analysis, several redundant properties were identified and consolidated:

- Properties about ADMIN access (3.2, 5.5) were consolidated into Property 2
- Properties about non-ADMIN access denial (3.1, 5.6, 5.7, 9.6) were consolidated into Property 3  
- Properties about token validation (3.5, 5.8, 9.4) were consolidated into Property 4
- Properties about error handling for non-existent users (2.4, 6.4) were consolidated into Property 5
- Properties about access control implementation (9.3, 9.5) were covered by existing access control properties

### Core CRUD Properties

**Property 1: User creation generates required fields**
*For any* valid user creation request, the system should create a user with auto-generated id and client_id assigned according to business rules
**Validates: Requirements 2.1, 2.2**

**Property 2: ADMIN users have full access**
*For any* valid user management operation, when performed by an ADMIN user, the operation should succeed with appropriate response codes
**Validates: Requirements 3.2, 5.5**

**Property 3: Non-ADMIN users are denied access**
*For any* user management operation, when performed by MANAGER or EMPLOYEE users, the system should return 403 Forbidden
**Validates: Requirements 3.1, 5.6, 5.7, 9.6**

**Property 4: JWT token validation is enforced**
*For any* request with a JWT token, the system should validate signature, expiration, and role claims correctly
**Validates: Requirements 3.5, 5.8, 9.4**

**Property 5: Non-existent user operations return 404**
*For any* operation on a non-existent user ID, the system should return 404 Not Found
**Validates: Requirements 2.4, 6.4**

**Property 6: User listing includes pagination**
*For any* GET /users request, the system should return all users with proper pagination metadata
**Validates: Requirements 2.3, 7.4**

**Property 7: User updates preserve immutable fields**
*For any* user update operation, the system should update only mutable fields and preserve id and client_id
**Validates: Requirements 2.5**

**Property 8: User deletion removes records**
*For any* existing user, deletion should remove the user from the system completely
**Validates: Requirements 2.6**

### Authentication and Authorization Properties

**Property 9: Unauthenticated requests are rejected**
*For any* user management endpoint accessed without authentication, the system should return 401 Unauthorized
**Validates: Requirements 3.3**

**Property 10: Invalid tokens are rejected**
*For any* malformed or invalid JWT token, the system should return 401 Unauthorized with appropriate error message
**Validates: Requirements 3.4**

### Validation Properties

**Property 11: Invalid user data is rejected**
*For any* user creation or update with invalid data, the system should return 400 Bad Request with detailed validation errors
**Validates: Requirements 6.1**

**Property 12: Missing required fields are rejected**
*For any* user creation request missing required fields, the system should return 400 Bad Request specifying missing fields
**Validates: Requirements 6.2**

**Property 13: Duplicate usernames are rejected**
*For any* user creation or update with a duplicate username, the system should return 409 Conflict
**Validates: Requirements 6.3**

**Property 14: Malformed JSON is rejected**
*For any* request with malformed JSON, the system should return 400 Bad Request with parsing error details
**Validates: Requirements 6.5**

### Response Format Properties

**Property 15: Successful operations return correct status codes**
*For any* successful user management operation, the system should return appropriate HTTP status codes (200, 201, 204)
**Validates: Requirements 7.1**

**Property 16: Error responses follow consistent format**
*For any* error condition, the system should return consistent error response format with code, message, and details
**Validates: Requirements 7.2**

**Property 17: Data responses match OpenAPI schema**
*For any* successful data response, the JSON structure should match the OpenAPI schema exactly
**Validates: Requirements 7.3**

**Property 18: Content type support is consistent**
*For any* endpoint, the system should support application/json content type for all operations
**Validates: Requirements 7.5**

### Edge Case Properties

**Property 19: Duplicate username creation is rejected**
*For any* user creation request with a username that already exists, the system should return 409 Conflict
**Validates: Requirements 8.14**

**Property 20: Invalid ID formats are rejected**
*For any* request with an invalid ID format, the system should return 400 Bad Request with format validation error
**Validates: Requirements 8.15**

**Property 21: Empty update requests are rejected**
*For any* user update request with empty or no valid fields, the system should return 400 Bad Request or 422 Unprocessable Entity
**Validates: Requirements 8.16**

**Property 22: Non-existent user deletion returns 404**
*For any* deletion attempt on a non-existent user, the system should return 404 Not Found
**Validates: Requirements 8.17**

**Property 23: Pagination beyond bounds is handled gracefully**
*For any* pagination request beyond available pages, the system should return 200 OK with empty list or 404 as per contract specification
**Validates: Requirements 8.18**

### ABAC and Tenant Isolation Properties

**Property 24: Tenant isolation is enforced**
*For any* user operation, the system should only allow access to users within the same client_id (tenant)
**Validates: Requirements 10.1, 10.2, 10.3, 10.7**

**Property 25: Cross-tenant access is denied**
*For any* attempt to access users from a different client_id, the system should return 403 Forbidden or 404 Not Found
**Validates: Requirements 10.7**

**Property 26: New users inherit creator's tenant**
*For any* user creation operation, the new user should automatically receive the creator's client_id
**Validates: Requirements 10.4**

**Property 27: Tenant-scoped user listing**
*For any* GET /users request, the system should return only users with the same client_id as the requesting user
**Validates: Requirements 10.2**

### User Lifecycle State Machine Properties

**Property 28: Valid state transitions are allowed**
*For any* valid state transition (ACTIVE↔INACTIVE, ACTIVE→DELETED, INACTIVE→DELETED), the system should update the user status successfully
**Validates: Requirements 11.2, 11.3, 11.4**

**Property 29: Invalid state transitions are rejected**
*For any* invalid state transition (from DELETED to any state), the system should return 409 Conflict or 422 Unprocessable Entity
**Validates: Requirements 11.5, 11.6**

**Property 30: DELETED is terminal state**
*For any* user in DELETED status, no further modifications should be allowed
**Validates: Requirements 11.4, 11.6**

**Property 31: Default status is ACTIVE**
*For any* new user creation without explicit status, the system should set status to ACTIVE
**Validates: Requirements 11.1**

### Business Rules Properties

**Property 32: ADMIN self-deletion is prevented**
*For any* ADMIN user attempting to delete their own account, the system should return 403 Forbidden or 422 Unprocessable Entity
**Validates: Requirements 12.1**

**Property 33: MANAGER cannot create ADMIN users**
*For any* MANAGER user attempting to create an ADMIN user, the system should return 422 Unprocessable Entity
**Validates: Requirements 12.2**

**Property 34: MANAGER cannot promote to ADMIN**
*For any* MANAGER user attempting to update another user's role to ADMIN, the system should return 422 Unprocessable Entity
**Validates: Requirements 12.3**

**Property 35: EMPLOYEE has read-only access**
*For any* EMPLOYEE user attempting create, update, or delete operations, the system should return 403 Forbidden
**Validates: Requirements 12.4**

**Property 36: Immutable fields are protected**
*For any* attempt to modify id or client_id fields, the system should return 400 Bad Request
**Validates: Requirements 12.5**

**Property 37: Role-based permissions are enforced**
*For any* operation, the system should enforce appropriate permissions based on user role within their tenant
**Validates: Requirements 12.7**

## Error Handling

### Error Response Strategy

The User CRUD API will implement a comprehensive error handling strategy that provides clear, actionable feedback while maintaining security best practices:

#### Standard Error Response Format
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error description",
    "details": "Additional context or validation details"
  }
}
```

#### HTTP Status Code Mapping

**Authentication Errors (401)**
- Missing JWT token
- Invalid JWT token signature
- Expired JWT token
- Malformed JWT token

**Authorization Errors (403)**
- Non-ADMIN user attempting user operations
- Valid token but insufficient permissions

**Validation Errors (400)**
- Missing required fields
- Invalid field values
- Malformed JSON payload
- Invalid data types
- Field constraint violations

**Resource Errors (404)**
- User not found by ID
- Invalid endpoint paths

**Conflict Errors (409)**
- Duplicate username
- Business rule violations

**Server Errors (500)**
- Unexpected system errors
- Database connection issues

### Error Handling Implementation

#### Validation Error Handling
```typescript
interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}
```

#### Security Error Handling
- Authentication errors will not reveal sensitive information
- Authorization errors will provide minimal context to prevent information disclosure
- All security events will be logged for monitoring

#### Business Logic Error Handling
- Client ID assignment failures
- Username uniqueness violations
- Role validation errors
- Status transition validation

## Testing Strategy

### Dual Testing Approach

The User CRUD API will implement both unit testing and property-based testing to ensure comprehensive coverage and correctness validation.

#### Unit Testing Approach

Unit tests will cover specific examples, edge cases, and integration points:

**Controller Layer Tests:**
- HTTP request/response handling
- Status code validation
- Error response formatting
- Authentication middleware integration

**Service Layer Tests:**
- Business logic validation
- Client ID assignment logic
- Data transformation
- Error condition handling

**Repository Layer Tests:**
- CRUD operations
- Data consistency
- Query operations
- In-memory storage behavior

**Integration Tests:**
- End-to-end request flows
- Authentication and authorization
- Error propagation
- Response format validation

#### Property-Based Testing Approach

Property-based tests will verify universal properties using **fast-check** library for JavaScript/TypeScript, configured to run a minimum of 100 iterations per property.

**Property Test Configuration:**
```typescript
import fc from 'fast-check';

// Configure property tests to run 100+ iterations
const propertyTestConfig = {
  numRuns: 100,
  verbose: true,
  seed: 42 // For reproducible tests
};
```

**Property Test Implementation Requirements:**
- Each property-based test must be tagged with a comment referencing the design document property
- Tag format: `**Feature: user-crud-api, Property {number}: {property_text}**`
- Each correctness property must be implemented by a single property-based test
- Tests must use smart generators that constrain to valid input spaces

**Example Property Test Structure:**
```typescript
describe('User CRUD Properties', () => {
  it('Property 1: User creation generates required fields', () => {
    /**
     * Feature: user-crud-api, Property 1: User creation generates required fields
     * For any valid user creation request, the system should create a user 
     * with auto-generated id and client_id assigned according to business rules
     */
    fc.assert(
      fc.property(
        validUserDataGenerator(),
        async (userData) => {
          const result = await userService.createUser(userData);
          expect(result.id).toBeDefined();
          expect(result.client_id).toBeDefined();
          expect(isValidClientId(result.client_id, result.role)).toBe(true);
        }
      ),
      propertyTestConfig
    );
  });
});
```

#### Test Data Generators

Smart generators will be implemented for property-based testing:

**User Data Generators:**
```typescript
const validUserDataGenerator = () => fc.record({
  username: fc.stringOf(fc.char(), { minLength: 3, maxLength: 50 }),
  role: fc.constantFrom('ADMIN', 'MANAGER', 'EMPLOYEE'),
  status: fc.constantFrom('ACTIVE', 'INACTIVE', 'SUSPENDED')
});

const invalidUserDataGenerator = () => fc.oneof(
  fc.record({ username: fc.constant(''), role: validRoleGenerator() }), // Empty username
  fc.record({ username: validUsernameGenerator(), role: fc.constant('INVALID') }), // Invalid role
  fc.record({ role: validRoleGenerator() }) // Missing username
);
```

**JWT Token Generators:**
```typescript
const validAdminTokenGenerator = () => generateJWT({ role: 'ADMIN', exp: futureTimestamp() });
const validManagerTokenGenerator = () => generateJWT({ role: 'MANAGER', exp: futureTimestamp() });
const validEmployeeTokenGenerator = () => generateJWT({ role: 'EMPLOYEE', exp: futureTimestamp() });
const invalidTokenGenerator = () => fc.oneof(
  fc.constant('invalid.token.format'),
  fc.constant(''), // Empty token
  generateJWT({ role: 'ADMIN', exp: pastTimestamp() }) // Expired token
);
```

#### Contract Testing Integration

Contract testing will be implemented using **Dredd** or **Newman** (Postman) to validate API responses against the auth-spec.yaml OpenAPI specification, as specified in Requirements 4.1-4.3:

**Dredd Configuration:**
```yaml
# dredd.yml
reporter: html
output: ./test-results/dredd-report.html
hookfiles: ./test/dredd-hooks.js
language: nodejs
server: http://localhost:3000
server-wait: 3
```

**Dredd Hooks for Authentication:**
```javascript
// test/dredd-hooks.js
const hooks = require('hooks');
const { generateTestTokens } = require('./test-utils');

hooks.beforeAll((transactions, done) => {
  // Generate test JWT tokens
  const tokens = generateTestTokens();
  // Set up test data
  done();
});

hooks.beforeEach((transaction, done) => {
  // Add authentication headers based on endpoint
  if (transaction.name.includes('ADMIN')) {
    transaction.request.headers['Authorization'] = `Bearer ${adminToken}`;
  }
  done();
});
```

**Alternative Newman Configuration:**
```json
{
  "collection": "./test/User-CRUD-API-Contract-Tests.postman_collection.json",
  "environment": "./test/test-environment.postman_environment.json",
  "reporters": ["html", "json"],
  "reporter-html-export": "./test-results/newman-report.html"
}
```

#### Comprehensive Test Scenario Coverage

The contract testing implementation will validate all scenarios specified in Requirements 4.4-4.6 and 8.1-8.13:

**Positive Scenarios (Requirements 8.1-8.5):**
- P-1: POST /users with ADMIN token → 201 with created user data
- P-2: GET /users/{id} with ADMIN token → 200 with user details  
- P-3: GET /users with ADMIN token → 200 with user list and pagination
- P-4: PUT /users/{id} with ADMIN token → 200 with updated user
- P-5: DELETE /users/{id} with ADMIN token → 204, subsequent GET → 404

**Negative Validation Scenarios (Requirements 8.6-8.8):**
- N-1: POST /users with missing username → 400 with validation error
- N-2: POST /users with invalid role ("CEO") → 400 with validation error
- N-3: PUT /users/{id} attempting to modify ID field → 400 with validation error

**Security and Access Control Scenarios (Requirements 8.9-8.13):**
- S-1: GET /users with MANAGER token → 403 Forbidden
- S-2: POST /users with EMPLOYEE token → 403 Forbidden
- S-3: PUT /users/{id} for non-existent user → 404 Not Found
- S-4: GET /users without authentication token → 401 Unauthorized
- S-5: PUT /users/{id} with MANAGER token → 403 Forbidden

**Edge Case Scenarios (Requirements 8.14-8.18):**
- E-1: POST /users with duplicate username → 409 Conflict
- E-2: GET /users/{id} with invalid ID format → 400 Bad Request
- E-3: PUT /users/{id} with empty request body → 400 Bad Request or 422 Unprocessable Entity
- E-4: DELETE /users/{id} for non-existent user → 404 Not Found
- E-5: GET /users with pagination beyond available pages → 200 OK with empty list or 404 as per contract

#### Test Coverage Requirements

**Minimum Coverage Targets:**
- Unit Tests: 90% code coverage
- Property Tests: 100% property coverage (all 37 properties implemented)
- Contract Tests: 100% endpoint coverage including all edge cases, ABAC scenarios, and business rule violations
- Integration Tests: All critical user journeys including tenant isolation and lifecycle management

**Test Execution Strategy:**
1. Unit tests run on every code change
2. Property tests run on every commit
3. Contract tests run on every build
4. Integration tests run on deployment pipeline

#### JWT Test Token Generation

As specified in Requirement 5, the system will include pre-generated JWT tokens for comprehensive authentication and authorization testing:

**Test Token Generation Strategy:**
```typescript
interface TestTokenConfig {
  role: 'ADMIN' | 'MANAGER' | 'EMPLOYEE';
  username: string;
  exp: number; // Expiration timestamp
  iat: number; // Issued at timestamp
}

class TestTokenGenerator {
  generateAdminToken(): string {
    // Generate valid JWT with ADMIN role claim for full access testing
    return jwt.sign({
      role: 'ADMIN',
      username: 'test-admin',
      exp: Math.floor(Date.now() / 1000) + (60 * 60), // 1 hour expiry
      iat: Math.floor(Date.now() / 1000)
    }, JWT_SECRET);
  }

  generateManagerToken(): string {
    // Generate valid JWT with MANAGER role for access denial testing
    return jwt.sign({
      role: 'MANAGER', 
      username: 'test-manager',
      exp: Math.floor(Date.now() / 1000) + (60 * 60),
      iat: Math.floor(Date.now() / 1000)
    }, JWT_SECRET);
  }

  generateEmployeeToken(): string {
    // Generate valid JWT with EMPLOYEE role for access denial testing
    return jwt.sign({
      role: 'EMPLOYEE',
      username: 'test-employee', 
      exp: Math.floor(Date.now() / 1000) + (60 * 60),
      iat: Math.floor(Date.now() / 1000)
    }, JWT_SECRET);
  }

  generateExpiredToken(): string {
    // Generate expired token for invalid token testing
    return jwt.sign({
      role: 'ADMIN',
      username: 'test-admin',
      exp: Math.floor(Date.now() / 1000) - 3600, // Expired 1 hour ago
      iat: Math.floor(Date.now() / 1000) - 7200
    }, JWT_SECRET);
  }

  generateInvalidToken(): string {
    // Generate malformed token for invalid signature testing
    return 'invalid.jwt.token';
  }
}
```

**Token Usage in Testing:**
- **ADMIN tokens** (Requirement 5.5): Grant full access to all user management operations
- **MANAGER tokens** (Requirement 5.6): Denied access with 403 Forbidden responses
- **EMPLOYEE tokens** (Requirement 5.7): Denied access with 403 Forbidden responses
- **Invalid/Expired tokens** (Requirement 5.8): Proper signature, expiration, and role claim validation

This comprehensive testing strategy ensures that the User CRUD API meets all correctness properties while maintaining high code quality and specification compliance.
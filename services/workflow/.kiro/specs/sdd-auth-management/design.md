# Design Document

## Overview

The SDD Auth Management system implements a specification-driven approach to authentication and authorization using OpenAPI 3.0 specifications. The system consists of an authentication service that generates JWT tokens with role-based claims and enforces access control through middleware validation. The architecture follows microservice patterns with clear separation between specification, generation, and implementation layers.

## Architecture

The system employs a three-tier architecture:

1. **Specification Layer**: OpenAPI 3.0 specification defining auth contracts
2. **Service Layer**: Generated backend service with custom business logic
3. **Client Layer**: Generated SDKs for frontend integration

```mermaid
graph TB
    A[OpenAPI Spec] --> B[OpenAPI Generator]
    B --> C[Backend Service Stub]
    B --> D[Frontend SDK]
    C --> E[Auth Service Implementation]
    E --> F[JWT Generation]
    E --> G[RBAC Middleware]
    H[Client Request] --> G
    G --> I[Protected Endpoints]
```

## Components and Interfaces

### OpenAPI Specification (auth-spec.yaml)
- Defines `/login` endpoint with credential input and JWT response schemas
- Defines `/users` endpoint with JWT bearer authentication requirements
- Specifies security schemes for JWT token validation
- Includes comprehensive error response schemas

### Authentication Service
- **LoginHandler**: Processes authentication requests and generates JWT tokens
- **JWTService**: Handles token creation with role claims (hardcoded ADMIN for demo)
- **AuthMiddleware**: Validates JWT tokens and enforces role-based access control
- **UserHandler**: Protected endpoint requiring ADMIN role access

### Generated Components
- **Server Stubs**: Type-safe endpoint handlers matching OpenAPI contracts
- **Data Models**: Request/response types generated from OpenAPI schemas
- **Client SDK**: Frontend library with authentication methods and token management

## Data Models

### Login Request
```typescript
interface LoginRequest {
  username: string;
  password: string;
}
```

### Login Response
```typescript
interface LoginResponse {
  token: string;
  expiresIn: number;
  tokenType: "Bearer";
}
```

### JWT Claims
```typescript
interface JWTClaims {
  sub: string;        // Subject (user ID)
  role: string;       // User role (ADMIN for demo)
  exp: number;        // Expiration timestamp
  iat: number;        // Issued at timestamp
}
```

### Error Response
```typescript
interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
}
```

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system-essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*
### Property Reflection

After reviewing all testable properties from the prework analysis, I've identified several areas where properties can be consolidated:

**Redundancy Analysis:**
- Properties 2.1, 2.2, and 6.4 all test interface matching between generated code and OpenAPI specs - these can be combined into one comprehensive property
- Properties 3.1, 3.2, 3.3, and 3.4 all relate to JWT generation and can be consolidated into fewer properties
- Properties 4.1, 4.2, and 4.3 test different aspects of access control but are complementary and should remain separate
- Properties 5.1 and 5.3 both test SDK functionality and can be combined

**Consolidated Properties:**
- **Interface Compliance**: Combines spec-to-code matching validation
- **JWT Generation**: Combines token creation, format, and role inclusion
- **Access Control**: Maintains separate properties for different authorization scenarios
- **SDK Generation**: Combines client method generation and token management

Property 1: Generated code interface compliance
*For any* OpenAPI specification and generated backend code, all generated interfaces, models, and endpoint handlers should exactly match the specification schemas and definitions
**Validates: Requirements 2.1, 2.2, 6.1, 6.4**

Property 2: JWT generation with role claims
*For any* valid login request, the generated JWT should be properly formatted according to JWT standards, contain an ADMIN role claim, and be suitable for subsequent API authentication
**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

Property 3: ADMIN role access control
*For any* request to protected endpoints with a valid JWT containing ADMIN role, access should be granted with successful response
**Validates: Requirements 4.1**

Property 4: Non-ADMIN role access denial
*For any* request to protected endpoints with a valid JWT not containing ADMIN role, access should be denied with HTTP 403 Forbidden response
**Validates: Requirements 4.2**

Property 5: Unauthenticated request handling
*For any* request to protected endpoints without valid JWT authentication, the system should return HTTP 401 Unauthorized
**Validates: Requirements 4.3**

Property 6: JWT claims extraction and validation
*For any* valid JWT token, the system should correctly extract and verify role claims for authorization decisions
**Validates: Requirements 4.4**

Property 7: Access denial error messaging
*For any* access denial scenario, the system should provide clear error messages indicating the specific authorization failure reason
**Validates: Requirements 4.5**

Property 8: SDK generation completeness
*For any* OpenAPI specification, the generated Frontend Auth SDK should include typed client methods for all defined endpoints with automatic JWT token management
**Validates: Requirements 5.1, 5.3**

Property 9: SDK error handling
*For any* authentication failure scenario when using the SDK, proper error handling should be provided with meaningful error information
**Validates: Requirements 5.4**

Property 10: Request/response schema validation
*For any* API request or response, the system should enforce strict compliance with OpenAPI schema definitions
**Validates: Requirements 6.2**

## Error Handling

The system implements comprehensive error handling across all layers:

### Authentication Errors
- **401 Unauthorized**: Missing or invalid JWT tokens
- **403 Forbidden**: Valid JWT but insufficient role permissions
- **400 Bad Request**: Malformed login credentials or invalid request format

### Validation Errors
- **422 Unprocessable Entity**: Request data that fails OpenAPI schema validation
- **500 Internal Server Error**: JWT generation failures or system errors

### Error Response Format
All errors follow a consistent structure matching the OpenAPI specification:
```json
{
  "error": "error_code",
  "message": "Human-readable error description",
  "statusCode": 400
}
```

## Testing Strategy

The testing approach combines unit testing and property-based testing to ensure comprehensive coverage:

### Unit Testing Framework
- **Framework**: Jest for JavaScript/TypeScript implementation
- **Coverage**: Specific examples, edge cases, and integration points
- **Focus**: Concrete scenarios like specific login attempts, known JWT payloads, and defined error conditions

### Property-Based Testing Framework
- **Framework**: fast-check for JavaScript/TypeScript
- **Configuration**: Minimum 100 iterations per property test
- **Coverage**: Universal properties across all valid inputs
- **Focus**: JWT generation consistency, access control enforcement, and interface compliance

### Testing Approach
- **Implementation-first**: Implement functionality before writing corresponding tests
- **Dual coverage**: Both unit tests and property tests for comprehensive validation
- **Early validation**: Property tests placed close to implementation to catch errors quickly

### Test Organization
- Unit tests verify specific examples and edge cases
- Property tests verify universal correctness properties
- Integration tests validate end-to-end authentication flows
- Generated code tests ensure specification compliance

Each property-based test will be tagged with comments referencing the specific correctness property from this design document using the format: **Feature: sdd-auth-management, Property {number}: {property_text}**
# Contract Test Scenarios

This document outlines all contract test scenarios for the User CRUD API as specified in Requirements 4.4, 4.5, 4.6, and 8.1-8.13.

## Positive Test Scenarios (P-1 through P-5)

### P-1: POST /users (ADMIN) → 201
- **Description**: ADMIN user creates a new user successfully
- **Request**: POST /users with valid user data and ADMIN token
- **Expected Response**: 201 Created with user object
- **Validates**: Requirements 8.1

### P-2: GET /users/{id} (ADMIN) → 200
- **Description**: ADMIN user retrieves specific user by ID
- **Request**: GET /users/{id} with ADMIN token
- **Expected Response**: 200 OK with user object
- **Validates**: Requirements 8.2

### P-3: GET /users (ADMIN) → 200
- **Description**: ADMIN user retrieves list of all users
- **Request**: GET /users with ADMIN token
- **Expected Response**: 200 OK with user list and pagination
- **Validates**: Requirements 8.3

### P-4: PUT /users/{id} (ADMIN) → 200
- **Description**: ADMIN user updates existing user
- **Request**: PUT /users/{id} with valid update data and ADMIN token
- **Expected Response**: 200 OK with updated user object
- **Validates**: Requirements 8.4

### P-5: DELETE /users/{id} (ADMIN) → 204
- **Description**: ADMIN user deletes existing user
- **Request**: DELETE /users/{id} with ADMIN token
- **Expected Response**: 204 No Content
- **Follow-up**: GET /users/{id} should return 404
- **Validates**: Requirements 8.5

## Negative Validation Scenarios (N-1 through N-3)

### N-1: POST missing username → 400
- **Description**: Create user request missing required username field
- **Request**: POST /users with missing username, valid ADMIN token
- **Expected Response**: 400 Bad Request with validation error
- **Validates**: Requirements 8.6

### N-2: POST invalid role ("CEO") → 400
- **Description**: Create user request with invalid role value
- **Request**: POST /users with role "CEO" (not in enum), valid ADMIN token
- **Expected Response**: 400 Bad Request with validation error
- **Validates**: Requirements 8.7

### N-3: PUT attempt to modify ID → 400
- **Description**: Update user request attempting to modify immutable ID field
- **Request**: PUT /users/{id} with ID field in body, valid ADMIN token
- **Expected Response**: 400 Bad Request with validation error
- **Validates**: Requirements 8.8

## Security and Access Control Scenarios (S-1 through S-5)

### S-1: GET /users (MANAGER) → 403
- **Description**: MANAGER user attempts to list users (insufficient permissions)
- **Request**: GET /users with MANAGER token
- **Expected Response**: 403 Forbidden
- **Validates**: Requirements 8.9

### S-2: POST /users (EMPLOYEE) → 403
- **Description**: EMPLOYEE user attempts to create user (insufficient permissions)
- **Request**: POST /users with valid data and EMPLOYEE token
- **Expected Response**: 403 Forbidden
- **Validates**: Requirements 8.10

### S-3: PUT /users/{id} non-existent → 404
- **Description**: Update request for non-existent user ID
- **Request**: PUT /users/{non-existent-id} with valid data and ADMIN token
- **Expected Response**: 404 Not Found
- **Validates**: Requirements 8.11

### S-4: GET /users without token → 401
- **Description**: Request without authentication token
- **Request**: GET /users without Authorization header
- **Expected Response**: 401 Unauthorized
- **Validates**: Requirements 8.12

### S-5: PUT /users/{id} (MANAGER) → 403
- **Description**: MANAGER user attempts to update user (insufficient permissions)
- **Request**: PUT /users/{id} with valid data and MANAGER token
- **Expected Response**: 403 Forbidden
- **Validates**: Requirements 8.13

## Additional Test Scenarios

### Token Validation Scenarios
- **Expired Token**: Request with expired JWT token → 401
- **Invalid Signature**: Request with JWT token signed with wrong key → 401
- **Malformed Token**: Request with malformed JWT token → 401
- **Missing Claims**: Request with JWT token missing required claims → 401

### Data Validation Scenarios
- **Username Too Short**: POST with username < 3 characters → 400
- **Username Too Long**: POST with username > 50 characters → 400
- **Invalid Username Pattern**: POST with username containing special characters → 400
- **Duplicate Username**: POST with existing username → 409
- **Invalid Status**: POST with invalid status value → 400

### Content Type Scenarios
- **Missing Content-Type**: POST without Content-Type header → 400
- **Wrong Content-Type**: POST with text/plain Content-Type → 400
- **Malformed JSON**: POST with invalid JSON body → 400

## Test Data Setup

The Dredd hooks will set up the following test data:

### Test Users
- **Admin User**: ID for testing GET operations
- **Manager User**: ID for testing access control
- **Employee User**: ID for testing access control

### Test Tokens
- **Valid ADMIN Token**: For positive scenarios
- **Valid MANAGER Token**: For access control testing
- **Valid EMPLOYEE Token**: For access control testing
- **Expired Token**: For token validation testing
- **Invalid Signature Token**: For token validation testing

## Expected Response Formats

### Success Response (User Object)
```json
{
  "id": "uuid",
  "username": "string",
  "role": "ADMIN|MANAGER|EMPLOYEE",
  "client_id": "string",
  "status": "ACTIVE|INACTIVE|SUSPENDED",
  "created_at": "ISO-8601 datetime",
  "updated_at": "ISO-8601 datetime"
}
```

### Success Response (User List)
```json
{
  "users": [/* array of user objects */],
  "pagination": {
    "total": 0,
    "page": 1,
    "limit": 20,
    "totalPages": 0
  }
}
```

### Error Response
```json
{
  "error": {
    "code": "string",
    "message": "string",
    "details": "string"
  }
}
```

## Test Execution

Run contract tests with:
```bash
npm run contract:test
```

This will:
1. Start the Auth Service on localhost:3000
2. Execute all test scenarios against the OpenAPI specification
3. Generate HTML report in test-results/dredd-report.html
4. Validate 100% specification compliance
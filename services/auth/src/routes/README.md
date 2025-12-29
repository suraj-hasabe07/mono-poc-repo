# User CRUD API Routes

This directory contains the routing configuration for the User CRUD API endpoints.

## Middleware Chain Configuration

The user endpoints are protected by a comprehensive middleware chain that ensures security and proper request handling:

### 1. Global Middleware (Applied in src/index.ts)
- **JSON Parser**: Parses incoming JSON requests with error handling
- **URL Encoded Parser**: Handles form-encoded requests
- **Standard Headers**: Sets consistent response headers
- **JSON Parse Error Handler**: Catches and handles malformed JSON

### 2. Route-Specific Middleware (Applied in userRoutes.ts)
- **userEndpointAuth**: Combined authentication and authorization middleware
  - Validates JWT tokens
  - Extracts user information
  - Enforces ADMIN-only access
  - Returns appropriate error responses for unauthorized access

### 3. Controller Layer
- **UserController**: Handles business logic and response formatting
- **Error Handling**: Catches and formats application errors

### 4. Global Error Handlers (Applied in src/index.ts)
- **Authentication Error Handler**: Handles auth-specific errors
- **Global Error Handler**: Catches any unhandled errors
- **404 Handler**: Handles unknown routes

## Route Definitions

All routes are mounted at `/users` and require ADMIN authentication:

- `POST /users` - Create new user
- `GET /users` - List all users (with pagination)
- `GET /users/:id` - Get specific user by ID
- `PUT /users/:id` - Update user (immutable fields: id, client_id)
- `DELETE /users/:id` - Delete user

## Security Requirements

Per requirements 9.3, 9.4, 9.5:
- All endpoints require valid JWT token
- All endpoints require ADMIN role
- Unauthorized requests return 401 (missing/invalid token)
- Forbidden requests return 403 (insufficient permissions)

## Error Handling Integration

The middleware chain integrates with the existing error handling system:
- Authentication errors are handled by the auth middleware
- Authorization errors are handled by the role middleware
- Application errors are handled by the controller
- Unhandled errors are caught by the global error handler

This ensures consistent error response format across all endpoints.
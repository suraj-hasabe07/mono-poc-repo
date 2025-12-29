# SDD Auth Management

A Specification-Driven Development (SDD) authentication service implementing JWT-based Role-Based Access Control (RBAC).

## Project Structure

```
├── auth-spec.yaml          # OpenAPI 3.0 specification
├── src/                    # Source code implementation
├── generated/              # Generated code from OpenAPI spec
│   ├── server/            # Generated server stubs
│   └── client/            # Generated client SDK
├── tests/                 # Test files
├── package.json           # Project dependencies and scripts
├── tsconfig.json          # TypeScript configuration
└── openapitools.json      # OpenAPI Generator configuration
```

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- npm or yarn

### Installation

```bash
npm install
```

### Generate Code from OpenAPI Specification

```bash
# Generate both server and client code
npm run generate

# Generate only server code
npm run generate:server

# Generate only client code
npm run generate:client

# Validate OpenAPI specification
npm run validate:spec
```

### Development

```bash
# Start development server
npm run dev

# Build the project
npm run build

# Start production server
npm start
```

### Testing

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage
```

## API Endpoints

### POST /login
Authenticate user and receive JWT token with role claims.

**Request:**
```json
{
  "username": "admin",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600,
  "tokenType": "Bearer"
}
```

### GET /users
Protected endpoint requiring ADMIN role. Returns list of users.

**Headers:**
```
Authorization: Bearer <jwt-token>
```

**Response:**
```json
{
  "users": [
    {
      "id": "user-123",
      "username": "admin",
      "role": "ADMIN"
    }
  ]
}
```

## Authentication Flow

1. Client sends credentials to `/login`
2. Server validates credentials and generates JWT with ADMIN role
3. Client includes JWT in Authorization header for protected endpoints
4. Server validates JWT and checks role permissions
5. Access granted/denied based on role requirements

## Role-Based Access Control

- **ADMIN**: Full access to all endpoints including `/users`
- **Unauthenticated**: Access only to `/login` endpoint

## Error Handling

All errors follow consistent format:
```json
{
  "error": "ERROR_CODE",
  "message": "Human-readable error description",
  "statusCode": 400
}
```

## Generated Code

The project uses OpenAPI Generator to create:
- **Server stubs**: Type-safe Express.js handlers matching the specification
- **Client SDK**: TypeScript client library with automatic JWT token management
- **Data models**: Request/response types ensuring specification compliance
# Auth Service - User CRUD API

A SPEC-D1 compliant User CRUD API implementation within the Auth Service, featuring comprehensive property-based testing and contract validation.

## Project Structure

```
├── src/
│   ├── models/
│   │   └── User.ts                 # User entity and related types
│   ├── interfaces/
│   │   ├── UserService.ts          # Business logic interface
│   │   ├── UserRepository.ts       # Data access interface
│   │   └── UserController.ts       # HTTP controller interface
│   └── types/
│       └── errors.ts               # Custom error types
├── tests/
│   ├── generators/
│   │   ├── user-generators.ts      # Property test generators for users
│   │   └── jwt-generators.ts       # JWT token generators
│   ├── utils/
│   │   └── property-test-config.ts # Property testing configuration
│   └── setup.ts                    # Test setup and utilities
├── auth-spec.yaml                  # OpenAPI specification
├── package.json                    # Dependencies and scripts
├── tsconfig.json                   # TypeScript configuration
└── vitest.config.ts               # Test configuration
```

## Features

- **SPEC-D1 Compliance**: Strict adherence to OpenAPI specification
- **Property-Based Testing**: Comprehensive testing with fast-check
- **Role-Based Access Control**: ADMIN-only access to user operations
- **Contract Testing**: Dredd integration for API validation
- **TypeScript**: Full type safety and interfaces
- **In-Memory Database**: Mock storage for development and testing

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run property-based tests specifically
npm run test:property

# Run contract tests
npm run contract:test
```

### Building

```bash
npm run build
```

## API Endpoints

All endpoints require ADMIN role authentication via JWT Bearer token:

- `POST /users` - Create new user
- `GET /users` - List all users (with pagination)
- `GET /users/{id}` - Get user by ID
- `PUT /users/{id}` - Update user (id and client_id immutable)
- `DELETE /users/{id}` - Delete user

## Testing Strategy

### Property-Based Testing

The project uses fast-check for property-based testing with 18 correctness properties:

1. **User creation generates required fields**
2. **ADMIN users have full access**
3. **Non-ADMIN users are denied access**
4. **JWT token validation is enforced**
5. **Non-existent user operations return 404**
6. **User listing includes pagination**
7. **User updates preserve immutable fields**
8. **User deletion removes records**
9. **Unauthenticated requests are rejected**
10. **Invalid tokens are rejected**
11. **Invalid user data is rejected**
12. **Missing required fields are rejected**
13. **Duplicate usernames are rejected**
14. **Malformed JSON is rejected**
15. **Successful operations return correct status codes**
16. **Error responses follow consistent format**
17. **Data responses match OpenAPI schema**
18. **Content type support is consistent**

### Contract Testing

Uses Dredd to validate API responses against the auth-spec.yaml OpenAPI specification, ensuring 100% compliance.

## License

MIT
---
inclusion: always
---

# Project Structure

## Monorepo Layout

```
.
├── backend/              # Express.js API server
├── frontend/             # React SPA
├── docker-compose.yml    # PostgreSQL database setup
└── package.json          # Root workspace (testing tools)
```

## Backend Structure (`backend/`)

```
backend/
├── src/
│   ├── index.ts              # Server entry point, middleware setup
│   ├── db/
│   │   ├── connection.ts     # PostgreSQL connection pool
│   │   ├── migrate.ts        # Database initialization
│   │   └── migrations.sql    # SQL schema definitions
│   ├── models/
│   │   └── User.ts           # User data model and database operations
│   ├── services/
│   │   ├── AuthService.ts    # Authentication business logic
│   │   ├── MFAService.ts     # MFA/TOTP operations
│   │   └── SessionService.ts # Session management
│   ├── routes/
│   │   ├── auth.ts           # Auth endpoints (login, register, logout)
│   │   └── user.ts           # User endpoints (profile)
│   └── middleware/
│       ├── auth.ts           # Session authentication middleware
│       ├── errorHandler.ts   # Global error handling
│       └── validation.ts     # Request validation
├── dist/                     # Compiled JavaScript output
├── .env                      # Environment configuration
└── package.json
```

### Backend Conventions

- **Models**: Database operations, data validation, password hashing
- **Services**: Business logic, orchestration between models
- **Routes**: HTTP endpoint definitions, request/response handling
- **Middleware**: Cross-cutting concerns (auth, validation, errors)
- **File Extensions**: Use `.js` extension in imports (ES modules)
- **Error Handling**: Throw errors in services, catch in error handler middleware
- **Response Format**: Consistent JSON structure with `success` and `error` fields

## Frontend Structure (`frontend/`)

```
frontend/
├── src/
│   ├── main.tsx              # Application entry point
│   ├── App.tsx               # Root component with routing
│   ├── index.css             # Global styles
│   ├── pages/
│   │   ├── Login.tsx         # Login page
│   │   ├── Register.tsx      # Registration page
│   │   ├── VerifyMFA.tsx     # MFA verification page
│   │   └── Welcome.tsx       # Protected welcome page
│   ├── components/
│   │   └── ProtectedRoute.tsx # Route guard component
│   ├── context/
│   │   └── AuthContext.tsx   # Global auth state management
│   ├── api/
│   │   └── client.ts         # Axios HTTP client configuration
│   └── test-setup.ts         # Vitest test configuration
├── dist/                     # Build output
├── index.html                # HTML template
├── .env                      # Environment configuration
└── package.json
```

### Frontend Conventions

- **Pages**: Full page components, one per route
- **Components**: Reusable UI components
- **Context**: Global state management using React Context
- **API**: Centralized HTTP client with interceptors
- **Routing**: React Router with protected routes
- **Auth Flow**: Context provider wraps app, ProtectedRoute guards routes

## Testing Conventions

- **Test Files**: Co-located with source files using `.test.ts` or `.test.tsx` suffix
- **Test Framework**: Vitest for both backend and frontend
- **Coverage**: Unit tests for services, models, and middleware
- **Property Testing**: Use fast-check for property-based tests where applicable

## Code Style

- **TypeScript**: Strict mode enabled, explicit types preferred
- **Async/Await**: Preferred over promises for async operations
- **Error Handling**: Try-catch in route handlers, throw in services
- **Naming**: camelCase for functions/variables, PascalCase for components/types
- **Exports**: Named exports preferred, default exports for React components
- **Comments**: JSDoc comments for public functions, inline comments for complex logic

# B2B2C Platform Monorepo

This monorepo consolidates all 7 successful PoC projects into a unified platform structure for B2B2C integrations.

## 🏗️ Architecture Overview

The platform consists of 7 microservices, each validated as independent PoCs and now integrated into a cohesive system:

### Services

1. **Auth Service** (`services/auth`) - JWT-based authentication and user management
2. **Config Service** (`services/config`) - Dynamic data schema management
3. **Instance Service** (`services/instance`) - Dynamic validation and business rules
4. **Frontend Service** (`services/frontend`) - React-based UI with schema reflection
5. **MFA Service** (`services/mfa`) - Multi-factor authentication and device management
6. **Compliance Service** (`services/compliance`) - Multi-currency and audit logging
7. **Workflow Service** (`services/workflow`) - Business process and authorization management

### Shared Infrastructure

- **Shared Libraries** (`packages/`) - Common utilities, types, and SDKs
- **Documentation** (`docs/`) - API documentation and integration guides
- **Tools** (`tools/`) - Development and deployment utilities
- **Tests** (`tests/`) - Integration and end-to-end tests

## 🚀 Quick Start

```bash
# Install dependencies for all services
npm install

# Start all services in development mode
npm run dev

# Run all tests
npm run test

# Build all services
npm run build
```

## 📋 Service Ports

- Auth Service: `http://localhost:3001`
- Config Service: `http://localhost:3002`
- Instance Service: `http://localhost:3003`
- Frontend Service: `http://localhost:3004`
- MFA Service: `http://localhost:3005`
- Compliance Service: `http://localhost:3006`
- Workflow Service: `http://localhost:3007`

## 🧪 Validation Status

All services have been validated with their original PoC test suites:

- ✅ **PoC-1 (Auth)**: User CRUD API and comprehensive QA scenarios
- ✅ **PoC-2 (Config)**: Dynamic data schema management
- ✅ **PoC-3 (Instance)**: Dynamic validation system
- ✅ **PoC-4 (Frontend)**: Schema-driven UI components
- ✅ **PoC-5 (MFA)**: Multi-device authentication
- ✅ **PoC-6 (Compliance)**: Multi-currency and audit logging
- ✅ **PoC-7 (Workflow)**: Authorization and workflow management

## 📚 Documentation

- [API Documentation](./docs/api/)
- [Integration Guide](./docs/integration/)
- [Development Guide](./docs/development/)
- [Deployment Guide](./docs/deployment/)

## 🔧 Development

Each service maintains its original functionality while being integrated into the monorepo structure. Services communicate via REST APIs and shared event systems.

### Service Dependencies

```mermaid
graph TD
    A[Frontend Service] --> B[Auth Service]
    A --> C[Config Service]
    A --> D[Instance Service]
    B --> E[MFA Service]
    B --> F[Compliance Service]
    C --> D
    D --> F
    G[Workflow Service] --> B
    G --> F
```

## 🏃‍♂️ Running Individual Services

```bash
# Auth Service
npm run dev:auth

# Config Service
npm run dev:config

# Instance Service
npm run dev:instance

# Frontend Service
npm run dev:frontend

# MFA Service
npm run dev:mfa

# Compliance Service
npm run dev:compliance

# Workflow Service
npm run dev:workflow
```

## 🧪 Testing

```bash
# Run all service tests
npm run test:all

# Run integration tests
npm run test:integration

# Run specific service tests
npm run test:auth
npm run test:config
npm run test:instance
```

## 📦 Packages

The `packages/` directory contains shared libraries:

- `@b2b2c/types` - Shared TypeScript types
- `@b2b2c/utils` - Common utilities
- `@b2b2c/sdk` - Client SDKs for all services
- `@b2b2c/validation` - Shared validation logic

## 🚀 Deployment

The platform supports multiple deployment strategies:

- **Docker Compose** - Local development and testing
- **Kubernetes** - Production deployment
- **Serverless** - Individual service deployment

See [Deployment Guide](./docs/deployment/) for detailed instructions.
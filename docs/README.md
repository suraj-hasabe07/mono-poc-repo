# B2B2C Platform Documentation

Welcome to the B2B2C Platform documentation. This platform consolidates 7 successful PoC projects into a unified microservices architecture.

## Documentation Structure

- [API Documentation](./api/) - REST API specifications for all services
- [Integration Guide](./integration/) - How to integrate with the platform
- [Development Guide](./development/) - Development setup and guidelines
- [Deployment Guide](./deployment/) - Production deployment instructions

## Quick Links

- [Getting Started](./getting-started.md)
- [Architecture Overview](./architecture.md)
- [Service Catalog](./services/)
- [SDK Documentation](./sdk/)

## Services Overview

### Core Services

1. **Auth Service** (Port 3001)
   - JWT-based authentication
   - User management and CRUD operations
   - Role-based access control

2. **Config Service** (Port 3002)
   - Dynamic schema management
   - Configuration versioning
   - Schema validation

3. **Instance Service** (Port 3003)
   - Business object management
   - Dynamic validation engine
   - Schema-driven data processing

4. **Frontend Service** (Port 3004)
   - React-based user interface
   - Schema-driven form generation
   - Real-time updates

### Extended Services

5. **MFA Service** (Port 3005)
   - Multi-factor authentication
   - Device management
   - Security monitoring

6. **Compliance Service** (Port 3006)
   - Multi-currency support
   - Audit logging
   - Regulatory compliance

7. **Workflow Service** (Port 3007)
   - Business process automation
   - Authorization workflows
   - Task management

## Getting Started

1. **Prerequisites**
   - Node.js 18+
   - Docker & Docker Compose
   - PostgreSQL 15+
   - Redis 7+

2. **Installation**
   ```bash
   # Clone the repository
   git clone <repository-url>
   cd b2b2c-platform-monorepo
   
   # Install dependencies
   npm install
   
   # Start services
   npm run dev
   ```

3. **Verification**
   ```bash
   # Run PoC validation tests
   npm run validate:all-pocs
   ```

## Architecture

The platform follows a microservices architecture with:

- **Service Mesh**: Each service is independently deployable
- **Shared Libraries**: Common types, utilities, and SDK
- **Event-Driven**: Services communicate via events and APIs
- **Database Per Service**: Each service owns its data
- **API Gateway**: Nginx reverse proxy for routing

## Development

### Workspace Structure

```
b2b2c-platform-monorepo/
├── services/           # Microservices
│   ├── auth/          # Authentication service
│   ├── config/        # Configuration service
│   ├── instance/      # Instance service
│   ├── frontend/      # Frontend service
│   ├── mfa/           # MFA service
│   ├── compliance/    # Compliance service
│   └── workflow/      # Workflow service
├── packages/          # Shared libraries
│   ├── types/         # TypeScript types
│   ├── utils/         # Utilities
│   └── sdk/           # Client SDK
├── tests/             # Integration tests
├── docs/              # Documentation
└── tools/             # Development tools
```

### Development Commands

```bash
# Start all services
npm run dev

# Build all services
npm run build

# Run tests
npm run test

# Run specific service
npm run dev:auth
npm run dev:config
npm run dev:instance

# Validate PoCs
npm run validate:poc1  # Auth service
npm run validate:poc3  # Instance service
npm run validate:poc5  # MFA service
```

## Deployment

### Docker Compose (Development)

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### Production Deployment

See [Deployment Guide](./deployment/) for detailed production deployment instructions including:

- Kubernetes manifests
- Helm charts
- CI/CD pipelines
- Monitoring setup

## Support

For questions and support:

- Check the [FAQ](./faq.md)
- Review [Troubleshooting Guide](./troubleshooting.md)
- Open an issue in the repository
- Contact the development team

## Contributing

See [Contributing Guide](./contributing.md) for development guidelines and contribution process.
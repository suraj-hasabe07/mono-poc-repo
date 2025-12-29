---
inclusion: always
---

# Technology Stack

## Backend

- **Runtime**: Node.js 18+
- **Framework**: Express.js 4.x
- **Language**: TypeScript 5.x with ES2020 modules
- **Database**: PostgreSQL 16 (via Docker)
- **Key Libraries**:
  - `pg` - PostgreSQL client
  - `bcrypt` - Password hashing
  - `speakeasy` - TOTP/MFA implementation
  - `qrcode` - QR code generation for MFA setup
  - `uuid` - Session token generation
  - `cookie-parser` - Cookie handling
  - `cors` - CORS middleware

## Frontend

- **Framework**: React 18.x
- **Language**: TypeScript 5.x
- **Build Tool**: Vite 5.x
- **Routing**: React Router 6.x
- **HTTP Client**: Axios
- **Key Libraries**:
  - `qrcode` - QR code display for MFA

## Testing

- **Framework**: Vitest 4.x
- **Frontend Testing**: @testing-library/react, jsdom
- **Property Testing**: fast-check

## Development Tools

- **Backend Dev Server**: tsx watch mode
- **TypeScript Compiler**: tsc
- **Module System**: ES modules (type: "module")

## Common Commands

### Database
```bash
# Start PostgreSQL database
docker-compose up -d

# Stop database
docker-compose down
```

### Backend
```bash
cd backend

# Install dependencies
npm install

# Development mode (auto-reload)
npm run dev

# Build TypeScript
npm run build

# Run production build
npm start

# Run tests
npm test

# Run tests in watch mode
npm run test:watch
```

### Frontend
```bash
cd frontend

# Install dependencies
npm install

# Development server (http://localhost:3000)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview

# Run tests
npm test
```

## TypeScript Configuration

- **Target**: ES2020
- **Module**: ES2020 (backend), ESNext (frontend)
- **Strict Mode**: Enabled
- **Source Maps**: Enabled (backend)
- **JSX**: react-jsx (frontend)

## Environment Variables

Backend requires `.env` file with database credentials, session secrets, and MFA configuration.
Frontend requires `.env` file with API base URL.
See `.env.example` files in respective directories.

# Authentication System

A minimal yet secure authentication system with multi-factor authentication (MFA), multi-device session management, and global logout functionality.

## Project Structure

```
.
├── backend/              # Express.js backend API
│   ├── src/
│   │   ├── index.js     # Server entry point
│   │   ├── db/          # Database configuration and migrations
│   │   ├── services/    # Business logic services
│   │   ├── routes/      # API routes
│   │   └── middleware/  # Express middleware
│   ├── package.json
│   └── .env
├── frontend/             # React.js frontend
│   ├── src/
│   │   ├── main.jsx     # Entry point
│   │   ├── App.jsx      # Root component
│   │   ├── pages/       # Page components
│   │   ├── components/  # Reusable components
│   │   ├── context/     # React context
│   │   └── api/         # API client
│   ├── package.json
│   └── .env
├── docker-compose.yml   # PostgreSQL database setup
└── README.md
```

## Getting Started

### Prerequisites

- Node.js 18+
- Docker and Docker Compose
- npm or yarn

### Installation

1. Start the PostgreSQL database:
```bash
docker-compose up -d
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Install frontend dependencies:
```bash
cd frontend
npm install
```

### Running the Application

1. Start the backend server:
```bash
cd backend
npm run dev
```

2. In another terminal, start the frontend development server:
```bash
cd frontend
npm run dev
```

The application will be available at `http://localhost:3000`

### Running Tests

Backend tests:
```bash
cd backend
npm test
```

Frontend tests:
```bash
cd frontend
npm test
```

## Environment Variables

### Backend (.env)
- `DB_HOST`: PostgreSQL host (default: localhost)
- `DB_PORT`: PostgreSQL port (default: 5432)
- `DB_NAME`: Database name (default: auth_system)
- `DB_USER`: Database user (default: postgres)
- `DB_PASSWORD`: Database password
- `PORT`: Server port (default: 3001)
- `NODE_ENV`: Environment (development/production)
- `SESSION_EXPIRY_HOURS`: Session expiration time in hours
- `SESSION_SECRET`: Secret key for session management
- `MFA_WINDOW`: Time window tolerance for TOTP verification

### Frontend (.env)
- `VITE_API_BASE_URL`: Backend API base URL (default: http://localhost:3001/api)

## API Endpoints

- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Initiate login
- `POST /api/auth/verify-mfa` - Complete login with MFA
- `POST /api/auth/logout` - Logout current session
- `POST /api/auth/logout-all` - Global logout
- `GET /api/auth/session` - Validate current session
- `GET /api/user/profile` - Get user profile

## Features

- User registration with email validation
- Secure login with credential verification
- Multi-factor authentication (TOTP)
- Multi-device session management
- Global logout across all devices
- Personalized welcome page
- Error handling and validation

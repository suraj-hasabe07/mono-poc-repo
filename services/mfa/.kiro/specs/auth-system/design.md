# Design Document

## Overview

The authentication system is a minimal yet secure solution for user authentication, supporting registration, credential-based login, multi-factor authentication (MFA), multi-device session management, and global logout functionality. The system follows a layered architecture with clear separation between authentication logic, session management, and user interface components.

The system will be implemented as a web application with a backend API for authentication operations and a frontend providing three main UI components: Login UI, MFA Verification UI, and Welcome Page. Sessions will be managed using secure tokens that can be validated across multiple devices.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    subgraph "Frontend Layer"
        LoginUI[Login UI]
        MFAUI[MFA Verification UI]
        WelcomePage[Welcome Page]
    end
    
    subgraph "Backend Layer"
        AuthService[Authentication Service]
        SessionService[Session Management Service]
        MFAService[MFA Service]
        UserService[User Service]
    end
    
    subgraph "Data Layer"
        UserDB[(User Database)]
        SessionDB[(Session Store)]
    end
    
    LoginUI --> AuthService
    MFAUI --> MFAService
    WelcomePage --> SessionService
    
    AuthService --> UserService
    AuthService --> MFAService
    MFAService --> SessionService
    
    UserService --> UserDB
    SessionService --> SessionDB
    MFAService --> UserDB
```

### Technology Stack

- **Frontend**: React.js with JavaScript/TypeScript
- **Backend**: Node.js with Express
- **Database**: PostgreSQL
- **Session Storage**: In-memory store (Map/Object)
- **MFA**: TOTP (Time-based One-Time Password) using `speakeasy`
- **Password Hashing**: bcrypt

## Components and Interfaces

### 1. User Service

**Responsibilities:**
- User registration
- Credential validation
- User data management

**Interface:**
```typescript
interface UserService {
  registerUser(username: string, email: string, password: string): Promise<User>
  validateCredentials(usernameOrEmail: string, password: string): Promise<User | null>
  getUserById(userId: string): Promise<User | null>
  userExists(username: string, email: string): Promise<boolean>
}
```

### 2. Authentication Service

**Responsibilities:**
- Orchestrate login flow
- Coordinate between user validation and MFA

**Interface:**
```typescript
interface AuthService {
  initiateLogin(usernameOrEmail: string, password: string): Promise<LoginResult>
  completeLogin(userId: string, mfaCode: string, deviceId: string): Promise<Session>
}

type LoginResult = {
  success: boolean
  userId?: string
  requiresMFA?: boolean
  error?: string
}
```

### 3. MFA Service

**Responsibilities:**
- Generate MFA secrets for new users
- Verify MFA codes
- Manage MFA state

**Interface:**
```typescript
interface MFAService {
  generateSecret(userId: string): Promise<MFASecret>
  verifyCode(userId: string, code: string): Promise<boolean>
  getMFASecret(userId: string): Promise<string>
}

type MFASecret = {
  secret: string
  qrCode: string
  backupCodes: string[]
}
```

### 4. Session Management Service

**Responsibilities:**
- Create and manage sessions
- Validate session tokens
- Handle global logout

**Interface:**
```typescript
interface SessionService {
  createSession(userId: string, deviceId: string): Promise<Session>
  validateSession(sessionToken: string): Promise<Session | null>
  getActiveSessions(userId: string): Promise<Session[]>
  terminateSession(sessionToken: string): Promise<void>
  terminateAllSessions(userId: string): Promise<void>
}

type Session = {
  sessionId: string
  userId: string
  deviceId: string
  token: string
  createdAt: Date
  expiresAt: Date
}
```

### 5. Frontend Components

#### Login UI Component
- Input fields for username/email and password
- Form validation
- Error message display
- Submit button triggering authentication

#### MFA Verification UI Component
- Input field for 6-digit MFA code
- Error message display
- Submit button for verification
- Option to resend code (if using SMS/email)

#### Welcome Page Component
- Personalized greeting with username
- Display current session info
- "Logout All Devices" button
- Navigation menu

## Data Models

### User Model
```typescript
type User = {
  id: string
  username: string
  email: string
  passwordHash: string
  mfaSecret: string
  createdAt: Date
  updatedAt: Date
}
```

### Session Model
```typescript
type Session = {
  sessionId: string
  userId: string
  deviceId: string
  token: string
  createdAt: Date
  expiresAt: Date
  isActive: boolean
}
```

### Device Model
```typescript
type Device = {
  deviceId: string
  userAgent: string
  ipAddress: string
  lastAccessedAt: Date
}
```


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Registration Properties

**Property 1: Successful registration creates account with MFA**
*For any* valid registration data (username, email, password), when a user registers, the system should create a new user account with the provided credentials and MFA should be enabled for that account.
**Validates: Requirements 1.1, 1.4**

**Property 2: Duplicate registration rejection**
*For any* existing user, attempting to register again with the same username or email should be rejected by the system.
**Validates: Requirements 1.2**

**Property 3: Invalid registration data rejection**
*For any* registration data with invalid format (malformed email, weak password, invalid username), the system should reject the registration and return validation errors.
**Validates: Requirements 1.3**

### Authentication Properties

**Property 4: Valid credentials verification**
*For any* registered user with known credentials, submitting those valid credentials should successfully verify against stored user data.
**Validates: Requirements 2.1**

**Property 5: Invalid credentials rejection**
*For any* credential combination that doesn't match a registered user, the system should reject the login attempt.
**Validates: Requirements 2.2**

**Property 6: Valid MFA code acceptance**
*For any* user with MFA enabled, when a valid TOTP code is generated for the current time window, the system should accept and verify the code.
**Validates: Requirements 3.1**

**Property 7: Invalid MFA code rejection**
*For any* user with MFA enabled, when an invalid or expired MFA code is submitted, the system should reject the verification.
**Validates: Requirements 3.2**

**Property 8: MFA success creates session**
*For any* user completing MFA verification successfully, the system should create a new session for the current device.
**Validates: Requirements 3.3**

### Session Management Properties

**Property 9: Session identifier uniqueness**
*For any* sequence of authentication completions, each created session should have a unique session identifier.
**Validates: Requirements 4.1**

**Property 10: Session independence**
*For any* user with multiple active sessions, operations on one session (validation, termination) should not affect other sessions for the same user.
**Validates: Requirements 4.2**

**Property 11: Valid session grants access**
*For any* valid, non-expired session token, the system should grant access without requiring re-authentication.
**Validates: Requirements 4.3**

**Property 12: Session metadata completeness**
*For any* created session, the stored session data should include device identifier and creation timestamp.
**Validates: Requirements 4.5**

### Global Logout Properties

**Property 13: Global logout terminates all sessions**
*For any* user with one or more active sessions, when global logout is initiated, all sessions for that user should be terminated and invalidated.
**Validates: Requirements 5.1, 5.2**

**Property 14: Invalidated session rejection**
*For any* session that has been invalidated (through logout or global logout), attempts to access the system with that session should be rejected.
**Validates: Requirements 5.3**

### Access Control Properties

**Property 15: Valid session grants welcome page access**
*For any* user with a valid session, accessing the welcome page should display the page content.
**Validates: Requirements 6.1**

**Property 16: Invalid session denies welcome page access**
*For any* request to access the welcome page without a valid session, the system should deny access and redirect to login.
**Validates: Requirements 6.2**

**Property 17: Welcome page displays user information**
*For any* authenticated user accessing the welcome page, the rendered page should contain the user's username and current session information.
**Validates: Requirements 6.3, 6.4**

### Error Handling Properties

**Property 18: Error operations display messages**
*For any* authentication operation that results in an error, the system should display a clear error message to the user.
**Validates: Requirements 7.1**

**Property 19: Sensitive information exclusion from errors**
*For any* error message generated by the system, the message should not contain sensitive information such as passwords, tokens, or internal system details.
**Validates: Requirements 7.5**

## Error Handling

### Error Categories

1. **Validation Errors**
   - Invalid email format
   - Weak password (< 8 characters, no special chars)
   - Empty required fields
   - Username already exists
   - Response: 400 Bad Request with specific field errors

2. **Authentication Errors**
   - Invalid credentials
   - Invalid MFA code
   - Expired MFA code
   - Response: 401 Unauthorized with generic message

3. **Authorization Errors**
   - Invalid or expired session token
   - Accessing protected resources without authentication
   - Response: 401 Unauthorized, redirect to login

4. **System Errors**
   - Database connection failures
   - Internal server errors
   - Response: 500 Internal Server Error with generic message, detailed logging

### Error Response Format

```typescript
type ErrorResponse = {
  success: false
  error: {
    code: string
    message: string
    fields?: Record<string, string>
  }
}
```

### Security Considerations

- Never expose whether a username/email exists in error messages
- Use generic messages for authentication failures ("Invalid credentials")
- Log detailed errors server-side but show generic messages to users
- Rate limit authentication attempts to prevent brute force
- Sanitize all error messages to prevent information leakage

## Testing Strategy

### Unit Testing

Unit tests will verify specific examples and edge cases:

1. **Registration Tests**
   - Test registration with valid data creates user
   - Test duplicate username/email rejection
   - Test password hashing is applied
   - Test MFA secret generation on registration

2. **Authentication Tests**
   - Test login with correct credentials succeeds
   - Test login with wrong password fails
   - Test login with non-existent user fails
   - Test empty credential handling

3. **MFA Tests**
   - Test TOTP code generation
   - Test valid code acceptance
   - Test expired code rejection
   - Test code reuse prevention

4. **Session Tests**
   - Test session creation with unique IDs
   - Test session validation
   - Test session expiration
   - Test global logout terminates all sessions

5. **UI Component Tests**
   - Test form validation
   - Test error message display
   - Test navigation flows

### Property-Based Testing

Property-based tests will verify universal properties across many randomly generated inputs using **fast-check** for JavaScript/Node.js.

**Configuration:**
- Each property test should run a minimum of 100 iterations
- Each test must be tagged with a comment referencing the design document property
- Tag format: `// Feature: auth-system, Property {number}: {property_text}`

**Property Test Coverage:**

1. **Registration Properties (Properties 1-3)**
   - Generate random valid user data and verify account creation
   - Generate random duplicate registrations and verify rejection
   - Generate random invalid formats and verify rejection

2. **Authentication Properties (Properties 4-8)**
   - Generate random credentials and verify validation
   - Generate random invalid credentials and verify rejection
   - Generate random TOTP codes and verify MFA flow

3. **Session Properties (Properties 9-12)**
   - Generate random session creation scenarios and verify uniqueness
   - Generate random multi-session scenarios and verify independence
   - Generate random session data and verify metadata completeness

4. **Logout Properties (Properties 13-14)**
   - Generate random multi-session scenarios and verify global logout
   - Generate random invalidated sessions and verify rejection

5. **Access Control Properties (Properties 15-17)**
   - Generate random valid/invalid sessions and verify access control
   - Generate random user data and verify welcome page rendering

6. **Error Handling Properties (Properties 18-19)**
   - Generate random error conditions and verify message display
   - Generate random errors and verify no sensitive data leakage

### Integration Testing

Integration tests will verify end-to-end flows:
- Complete registration → login → MFA → welcome page flow
- Multi-device session management
- Global logout across devices
- Error handling across the full stack

### Test Data Generation

For property-based testing, we'll need generators for:
- Valid usernames (alphanumeric, 3-20 chars)
- Valid emails (proper format)
- Valid passwords (8+ chars, mixed case, numbers, special chars)
- Invalid variants of all above
- TOTP codes (6 digits)
- Session tokens (UUIDs or JWTs)
- Device identifiers

## Implementation Notes

### Security Best Practices

1. **Password Storage**: Use bcrypt with salt rounds ≥ 10 or argon2id
2. **Session Tokens**: Use cryptographically secure random tokens (256-bit minimum)
3. **MFA Secrets**: Store encrypted, use secure random generation
4. **HTTPS Only**: All authentication endpoints must use HTTPS in production
5. **CSRF Protection**: Implement CSRF tokens for state-changing operations
6. **Rate Limiting**: Limit login attempts (5 per 15 minutes per IP)

### Session Management

- Session tokens should be stored in HTTP-only, secure cookies
- Session expiration: 24 hours of inactivity
- Refresh token mechanism for long-lived sessions (optional enhancement)
- Store sessions in-memory using a Map structure (can be upgraded to Redis for production scaling)

### MFA Implementation

- Use TOTP (RFC 6238) with 30-second time windows
- Allow 1 time window of tolerance for clock skew
- Generate QR codes for easy mobile app setup
- Provide backup codes (10 single-use codes) during MFA setup
- Consider SMS/email as alternative MFA methods (future enhancement)

### Database Schema

```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  mfa_secret VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sessions (
  session_id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  device_id VARCHAR(255) NOT NULL,
  token VARCHAR(512) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  is_active BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_token ON sessions(token);
```

### API Endpoints

```
POST   /api/auth/register          - Register new user
POST   /api/auth/login             - Initiate login (credential check)
POST   /api/auth/verify-mfa        - Complete login (MFA verification)
POST   /api/auth/logout            - Logout current session
POST   /api/auth/logout-all        - Global logout (all devices)
GET    /api/auth/session           - Validate current session
GET    /api/auth/sessions          - Get all active sessions
GET    /api/user/profile           - Get user profile (authenticated)
```

### Frontend Routes

```
/login              - Login UI
/verify-mfa         - MFA Verification UI
/welcome            - Welcome Page (authenticated)
/register           - Registration UI (optional)
```

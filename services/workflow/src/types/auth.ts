// Generated TypeScript interfaces based on OpenAPI specification

export interface LoginRequest {
  username: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  expiresIn: number;
  tokenType: 'Bearer';
}

export interface User {
  id: string;
  username: string;
  role: string;
}

export interface UsersResponse {
  users: User[];
}

export interface ErrorResponse {
  error: string;
  message: string;
  statusCode: number;
}

export interface JWTClaims {
  sub: string;        // Subject (user ID)
  role: string;       // User role (ADMIN for demo)
  exp: number;        // Expiration timestamp
  iat: number;        // Issued at timestamp
}

// Express request extensions for JWT claims
declare global {
  namespace Express {
    interface Request {
      user?: JWTClaims;
    }
  }
}
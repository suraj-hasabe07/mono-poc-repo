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
    sub: string;
    role: string;
    exp: number;
    iat: number;
}
declare global {
    namespace Express {
        interface Request {
            user?: JWTClaims;
        }
    }
}
//# sourceMappingURL=auth.d.ts.map
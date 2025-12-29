---
inclusion: always
---

# Product Overview

A minimal yet secure authentication system with multi-factor authentication (MFA), multi-device session management, and global logout functionality.

## Core Features

- User registration with email validation
- Secure login with credential verification
- Multi-factor authentication using TOTP (Time-based One-Time Password)
- Multi-device session management with individual session tracking
- Global logout capability across all devices
- Personalized welcome page for authenticated users

## Architecture

Full-stack application with:
- Backend API handling authentication, session management, and MFA
- Frontend SPA providing user interface for auth flows
- PostgreSQL database for persistent storage
- Cookie-based session management with secure tokens

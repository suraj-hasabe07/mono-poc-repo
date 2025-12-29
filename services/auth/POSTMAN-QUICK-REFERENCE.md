# 🚀 Postman Quick Reference - User CRUD API

## 🔗 Base URL
```
http://localhost:3000
```

## 🔑 Fresh JWT Tokens (Generated: Dec 10, 2025)

### ✅ ADMIN Token (Use for successful operations)
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLXRlc3QtdXNlciIsInJvbGUiOiJBRE1JTiIsImNsaWVudF9pZCI6InRlc3QtY2xpZW50LWFkbWluIiwiaWF0IjoxNzY1MzczNDIwLCJleHAiOjE3NjU0NTk4MjB9.Zi3ZPnLU619gqHvXaLZVpGnULD-y8g-_MfAvE6xynwY
```

### 🚫 MANAGER Token (Use for 403 Forbidden testing)
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Im1hbmFnZXItdGVzdC11c2VyIiwicm9sZSI6Ik1BTkFHRVIiLCJjbGllbnRfaWQiOiJ0ZXN0LWNsaWVudC1tYW5hZ2VyIiwiaWF0IjoxNzY1MzczNDIwLCJleHAiOjE3NjU0NTk4MjB9.fUAixVZi4cVfdCdeLw6wHyROnsJuzMG3wTzkjgGz0RI
```

### 🚫 EMPLOYEE Token (Use for 403 Forbidden testing)
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImVtcGxveWVlLXRlc3QtdXNlciIsInJvbGUiOiJFTVBMT1lFRSIsImNsaWVudF9pZCI6InRlc3QtY2xpZW50LWVtcGxveWVlIiwiaWF0IjoxNzY1MzczNDIwLCJleHAiOjE3NjU0NTk4MjB9.1_xlLVcvWiI-t0LSjwGnH-8hchhR6DdvWkTciSijmAE
```

### ⏰ EXPIRED Token (Use for 401 Unauthorized testing)
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImV4cGlyZWQtYWRtaW4tdXNlciIsInJvbGUiOiJBRE1JTiIsImNsaWVudF9pZCI6InRlc3QtY2xpZW50LWFkbWluIiwiaWF0IjoxNzY1MzczNDIwLCJleHAiOjE3NjUzNjk4MjB9.T7Gbp8eMW2v-s1Tx4Pw44H2f6nVOiXrk1FUg3i6k0bg
```

## 📋 Essential Test Cases

### 1. Health Check (No Auth)
```
GET {{base_url}}/health
```
**Expected:** 200 OK

### 2. Create User (ADMIN)
```
POST {{base_url}}/users
Authorization: Bearer {{admin_token}}
Content-Type: application/json

{
  "username": "testuser123",
  "role": "MANAGER",
  "status": "ACTIVE"
}
```
**Expected:** 201 Created

### 3. Get User (ADMIN)
```
GET {{base_url}}/users/{{user_id}}
Authorization: Bearer {{admin_token}}
```
**Expected:** 200 OK

### 4. List Users (ADMIN)
```
GET {{base_url}}/users?page=1&limit=10
Authorization: Bearer {{admin_token}}
```
**Expected:** 200 OK

### 5. Update User (ADMIN)
```
PUT {{base_url}}/users/{{user_id}}
Authorization: Bearer {{admin_token}}
Content-Type: application/json

{
  "username": "updateduser123",
  "status": "INACTIVE"
}
```
**Expected:** 200 OK

### 6. Delete User (ADMIN)
```
DELETE {{base_url}}/users/{{user_id}}
Authorization: Bearer {{admin_token}}
```
**Expected:** 204 No Content

## ❌ Error Test Cases

### Unauthenticated Access
```
GET {{base_url}}/users
(No Authorization header)
```
**Expected:** 401 Unauthorized

### Unauthorized Access (Non-ADMIN)
```
GET {{base_url}}/users
Authorization: Bearer {{manager_token}}
```
**Expected:** 403 Forbidden

### Invalid Data
```
POST {{base_url}}/users
Authorization: Bearer {{admin_token}}
Content-Type: application/json

{
  "role": "MANAGER"
}
```
**Expected:** 400 Bad Request (Missing username)

### Non-existent Resource
```
GET {{base_url}}/users/non-existent-id
Authorization: Bearer {{admin_token}}
```
**Expected:** 404 Not Found

## 🎯 Expected Response Formats

### Success Response
```json
{
  "id": "123e4567-e89b-12d3-a456-426614174000",
  "username": "testuser123",
  "role": "MANAGER",
  "client_id": "client_manager_abc123",
  "status": "ACTIVE",
  "created_at": "2025-12-10T10:30:00.000Z",
  "updated_at": "2025-12-10T10:30:00.000Z"
}
```

### Error Response
```json
{
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "Authorization header is required"
  }
}
```

### List Response
```json
{
  "users": [...],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

## 🔧 Postman Collection Variables

Set these in your collection variables:

| Variable | Value |
|----------|-------|
| `base_url` | `http://localhost:3000` |
| `admin_token` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `manager_token` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `employee_token` | `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...` |
| `user_id` | (auto-populated from create response) |

## 🚨 Common HTTP Status Codes

- **200 OK** - Successful GET/PUT
- **201 Created** - Successful POST
- **204 No Content** - Successful DELETE
- **400 Bad Request** - Validation errors
- **401 Unauthorized** - Missing/invalid token
- **403 Forbidden** - Insufficient permissions
- **404 Not Found** - Resource doesn't exist

## 🔄 Generate Fresh Tokens
```bash
node generate-test-tokens.js
```

---
**Need more details?** Check `POSTMAN-STEP-BY-STEP-GUIDE.md` for complete instructions!
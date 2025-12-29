# 📋 Complete Postman Testing Guide for User CRUD API

## 🚀 Quick Start

### 1. Start the Server
```bash
# Install dependencies (first time only)
npm install

# Start the development server
npm run dev
```

Server will be available at: `http://localhost:3000`

### 2. Generate Fresh JWT Tokens
```bash
# Generate fresh JWT tokens for testing
node generate-test-tokens.js
```

### 3. Import Postman Collection
1. Open Postman
2. Click "Import" 
3. Select `User-CRUD-API-Postman-Collection.json`
4. Update the collection variables with fresh tokens

## 🔑 Authentication Tokens

### ADMIN Token (Full Access)
Use this token for all successful operations (P-1 through P-5):
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLXRlc3QtdXNlciIsInJvbGUiOiJBRE1JTiIsImNsaWVudF9pZCI6InRlc3QtY2xpZW50LWFkbWluIiwiaWF0IjoxNzMzODU5NjAwLCJleHAiOjE3MzM5NDYwMDB9.SIGNATURE
```

### MANAGER Token (403 Testing)
Use this token to test authorization failures:
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Im1hbmFnZXItdGVzdC11c2VyIiwicm9sZSI6Ik1BTkFHRVIiLCJjbGllbnRfaWQiOiJ0ZXN0LWNsaWVudC1tYW5hZ2VyIiwiaWF0IjoxNzMzODU5NjAwLCJleHAiOjE3MzM5NDYwMDB9.SIGNATURE
```

### EMPLOYEE Token (403 Testing)
Use this token to test authorization failures:
```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImVtcGxveWVlLXRlc3QtdXNlciIsInJvbGUiOiJFTVBMT1lFRSIsImNsaWVudF9pZCI6InRlc3QtY2xpZW50LWVtcGxveWVlIiwiaWF0IjoxNzMzODU5NjAwLCJleHAiOjE3MzM5NDYwMDB9.SIGNATURE
```

## 📊 Test Scenarios Overview

The Postman collection includes all 13 test scenarios from the requirements:

### ✅ Positive Scenarios (P-1 to P-5)
- **P-1**: Create User (ADMIN) → 201
- **P-2**: Get User by ID (ADMIN) → 200  
- **P-3**: List All Users (ADMIN) → 200
- **P-4**: Update User (ADMIN) → 200
- **P-5**: Delete User (ADMIN) → 204 + Verification → 404

### ❌ Negative Scenarios (N-1 to N-3)
- **N-1**: POST Missing Username → 400
- **N-2**: POST Invalid Role ("CEO") → 400
- **N-3**: PUT Attempt to Modify ID → 400

### 🔒 Security Scenarios (S-1 to S-5)
- **S-1**: GET Users (MANAGER) → 403
- **S-2**: POST Users (EMPLOYEE) → 403
- **S-3**: PUT Non-existent User → 404
- **S-4**: GET Users Without Token → 401
- **S-5**: PUT Users (MANAGER) → 403

## 🔧 Manual Testing Instructions

### 1. Health Check (No Auth Required)
```
GET http://localhost:3000/health
```
**Expected**: 200 OK with health status

### 2. Create User (P-1)
```
POST http://localhost:3000/users
Headers:
  Authorization: Bearer [ADMIN_TOKEN]
  Content-Type: application/json

Body:
{
  "username": "testuser123",
  "role": "MANAGER", 
  "status": "ACTIVE"
}
```
**Expected**: 201 Created with auto-generated ID and client_id

### 3. Get User by ID (P-2)
```
GET http://localhost:3000/users/{user_id}
Headers:
  Authorization: Bearer [ADMIN_TOKEN]
```
**Expected**: 200 OK with user details

### 4. List All Users (P-3)
```
GET http://localhost:3000/users?page=1&limit=20
Headers:
  Authorization: Bearer [ADMIN_TOKEN]
```
**Expected**: 200 OK with user list and pagination

### 5. Update User (P-4)
```
PUT http://localhost:3000/users/{user_id}
Headers:
  Authorization: Bearer [ADMIN_TOKEN]
  Content-Type: application/json

Body:
{
  "username": "updateduser123",
  "status": "INACTIVE"
}
```
**Expected**: 200 OK with updated user (ID and client_id unchanged)

### 6. Delete User (P-5)
```
DELETE http://localhost:3000/users/{user_id}
Headers:
  Authorization: Bearer [ADMIN_TOKEN]
```
**Expected**: 204 No Content

## 📝 Expected Response Formats

### Success Response (User Object)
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

### Error Response Format
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid input data",
    "details": "Username is required"
  }
}
```

### User List Response
```json
{
  "users": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "username": "user1",
      "role": "MANAGER",
      "client_id": "client_manager_abc123",
      "status": "ACTIVE",
      "created_at": "2025-12-10T10:30:00.000Z",
      "updated_at": "2025-12-10T10:30:00.000Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 20,
    "totalPages": 1
  }
}
```

## 🧪 Testing Workflow

### Recommended Testing Order:

1. **Health Check** - Verify server is running
2. **P-1: Create User** - Create a test user with ADMIN token
3. **P-2: Get User** - Retrieve the created user by ID
4. **P-3: List Users** - Verify user appears in list
5. **P-4: Update User** - Modify user data
6. **N-1, N-2, N-3** - Test validation errors
7. **S-1, S-2, S-5** - Test authorization failures
8. **S-4** - Test authentication requirement
9. **S-3** - Test non-existent resource handling
10. **P-5** - Delete user and verify deletion

### Automated Testing with Collection Runner:

1. Import the collection into Postman
2. Set up environment variables with fresh tokens
3. Run the entire collection using Collection Runner
4. Review test results and assertions

## 🔍 Troubleshooting

### Common Issues:

1. **401 Unauthorized**
   - Check if JWT token is valid and not expired
   - Ensure Authorization header format: `Bearer {token}`
   - Generate fresh tokens using `node generate-test-tokens.js`

2. **403 Forbidden**
   - Verify you're using ADMIN token for user operations
   - Check token role claim is "ADMIN"

3. **404 Not Found**
   - Verify server is running on http://localhost:3000
   - Check endpoint URLs are correct
   - Ensure user ID exists for GET/PUT/DELETE operations

4. **400 Bad Request**
   - Check request body JSON format
   - Verify required fields are present
   - Ensure field values match validation rules

### Server Logs:
Monitor the server console for detailed error information and request logs.

## 📊 Test Assertions

The Postman collection includes comprehensive test assertions:

- **Status Code Validation**: Verifies correct HTTP status codes
- **Response Format Validation**: Checks JSON structure and required fields
- **Data Integrity Validation**: Ensures data consistency across operations
- **Error Format Validation**: Verifies error response structure
- **Security Validation**: Confirms proper authentication and authorization

## 🎯 Success Criteria

All tests should pass with the following results:
- ✅ 13/13 test scenarios executed successfully
- ✅ All HTTP status codes match expectations
- ✅ All response formats match OpenAPI specification
- ✅ All security controls working properly
- ✅ All validation rules enforced correctly

## 📚 Additional Resources

- **OpenAPI Specification**: `auth-spec.yaml`
- **Requirements Document**: `.kiro/specs/user-crud-api/requirements.md`
- **Design Document**: `.kiro/specs/user-crud-api/design.md`
- **Test Results**: `test-results/` directory

Happy Testing! 🚀
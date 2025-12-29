# 🚀 Complete Step-by-Step Postman Testing Guide for User CRUD API

## 📋 Table of Contents
1. [Prerequisites](#prerequisites)
2. [Server Setup](#server-setup)
3. [Token Generation](#token-generation)
4. [Postman Setup](#postman-setup)
5. [Testing Authenticated Users (ADMIN)](#testing-authenticated-users-admin)
6. [Testing Unauthenticated Users](#testing-unauthenticated-users)
7. [Testing Unauthorized Users (Non-ADMIN)](#testing-unauthorized-users-non-admin)
8. [Complete Test Scenarios](#complete-test-scenarios)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software
- ✅ Node.js (v18 or higher)
- ✅ Postman Desktop App or Web Version
- ✅ Terminal/Command Prompt

### Project Files
- ✅ Server running on `http://localhost:3000`
- ✅ `generate-test-tokens.js` script
- ✅ `User-CRUD-API-Postman-Collection.json` (optional)

---

## Server Setup

### Step 1: Start the Server
```bash
# Navigate to project directory
cd /path/to/your/project

# Install dependencies (first time only)
npm install

# Start the development server
npm run dev
```

### Step 2: Verify Server is Running
Open your browser and visit: `http://localhost:3000/health`

**Expected Response:**
```json
{
  "status": "healthy",
  "service": "auth-service-user-crud",
  "timestamp": "2025-12-10T13:24:43.064Z"
}
```

---

## Token Generation

### Step 3: Generate Fresh JWT Tokens
```bash
# Run the token generator
node generate-test-tokens.js
```

**Sample Output:**
```
🔑 Generating JWT Tokens for User CRUD API Testing

✅ ADMIN Token (for successful operations):
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLXRlc3QtdXNlciIsInJvbGUiOiJBRE1JTiIsImNsaWVudF9pZCI6InRlc3QtY2xpZW50LWFkbWluIiwiaWF0IjoxNzMzODU5NjAwLCJleHAiOjE3MzM5NDYwMDB9.SIGNATURE

📋 Copy this for Postman Authorization header:
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Copy and save these tokens:**
- 🟢 **ADMIN Token** - For successful operations
- 🟡 **MANAGER Token** - For testing 403 Forbidden
- 🔴 **EMPLOYEE Token** - For testing 403 Forbidden  
- ⏰ **EXPIRED Token** - For testing 401 Unauthorized

---

## Postman Setup

### Step 4: Create New Collection
1. Open Postman
2. Click **"New"** → **"Collection"**
3. Name it: **"User CRUD API Tests"**
4. Add description: **"Testing authenticated and unauthenticated access"**

### Step 5: Set Collection Variables
1. Click on your collection
2. Go to **"Variables"** tab
3. Add these variables:

| Variable Name | Initial Value | Current Value |
|---------------|---------------|---------------|
| `base_url` | `http://localhost:3000` | `http://localhost:3000` |
| `admin_token` | `[PASTE_ADMIN_TOKEN]` | `[PASTE_ADMIN_TOKEN]` |
| `manager_token` | `[PASTE_MANAGER_TOKEN]` | `[PASTE_MANAGER_TOKEN]` |
| `employee_token` | `[PASTE_EMPLOYEE_TOKEN]` | `[PASTE_EMPLOYEE_TOKEN]` |
| `user_id` | `` | `` |

---

## Testing Authenticated Users (ADMIN)

### Test 1: Health Check (No Authentication Required)

**Request Setup:**
```
Method: GET
URL: {{base_url}}/health
Headers: (none required)
```

**Expected Response:**
- Status: `200 OK`
- Body:
```json
{
  "status": "healthy",
  "service": "auth-service-user-crud",
  "timestamp": "2025-12-10T13:24:43.064Z"
}
```

### Test 2: Create User (ADMIN Authentication)

**Request Setup:**
```
Method: POST
URL: {{base_url}}/users
Headers:
  Authorization: Bearer {{admin_token}}
  Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "testuser123",
  "role": "MANAGER",
  "status": "ACTIVE"
}
```

**Expected Response:**
- Status: `201 Created`
- Body:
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

**Post-Response Script:**
```javascript
// Save user ID for subsequent tests
if (pm.response.code === 201) {
    const responseJson = pm.response.json();
    pm.collectionVariables.set("user_id", responseJson.id);
}
```

### Test 3: Get User by ID (ADMIN Authentication)

**Request Setup:**
```
Method: GET
URL: {{base_url}}/users/{{user_id}}
Headers:
  Authorization: Bearer {{admin_token}}
```

**Expected Response:**
- Status: `200 OK`
- Body: User object with matching ID

### Test 4: List All Users (ADMIN Authentication)

**Request Setup:**
```
Method: GET
URL: {{base_url}}/users?page=1&limit=10
Headers:
  Authorization: Bearer {{admin_token}}
```

**Expected Response:**
- Status: `200 OK`
- Body:
```json
{
  "users": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "username": "testuser123",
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
    "limit": 10,
    "totalPages": 1,
    "hasNextPage": false,
    "hasPreviousPage": false
  }
}
```

### Test 5: Update User (ADMIN Authentication)

**Request Setup:**
```
Method: PUT
URL: {{base_url}}/users/{{user_id}}
Headers:
  Authorization: Bearer {{admin_token}}
  Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "updateduser123",
  "status": "INACTIVE"
}
```

**Expected Response:**
- Status: `200 OK`
- Body: Updated user object

### Test 6: Delete User (ADMIN Authentication)

**Request Setup:**
```
Method: DELETE
URL: {{base_url}}/users/{{user_id}}
Headers:
  Authorization: Bearer {{admin_token}}
```

**Expected Response:**
- Status: `204 No Content`
- Body: (empty)

---

## Testing Unauthenticated Users

### Test 7: Access Without Token

**Request Setup:**
```
Method: GET
URL: {{base_url}}/users
Headers: (no Authorization header)
```

**Expected Response:**
- Status: `401 Unauthorized`
- Body:
```json
{
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "Authorization header is required"
  }
}
```

### Test 8: Access with Invalid Token

**Request Setup:**
```
Method: GET
URL: {{base_url}}/users
Headers:
  Authorization: Bearer invalid-token-here
```

**Expected Response:**
- Status: `401 Unauthorized`
- Body:
```json
{
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "Invalid or expired token"
  }
}
```

### Test 9: Access with Malformed Token

**Request Setup:**
```
Method: GET
URL: {{base_url}}/users
Headers:
  Authorization: InvalidFormat
```

**Expected Response:**
- Status: `401 Unauthorized`
- Body:
```json
{
  "error": {
    "code": "AUTHENTICATION_ERROR",
    "message": "Authorization header must be in format: Bearer <token>"
  }
}
```

---

## Testing Unauthorized Users (Non-ADMIN)

### Test 10: MANAGER Role Access

**Request Setup:**
```
Method: GET
URL: {{base_url}}/users
Headers:
  Authorization: Bearer {{manager_token}}
```

**Expected Response:**
- Status: `403 Forbidden`
- Body:
```json
{
  "error": {
    "code": "AUTHORIZATION_ERROR",
    "message": "Insufficient permissions",
    "details": "ADMIN role required to access user management endpoints"
  }
}
```

### Test 11: EMPLOYEE Role Access

**Request Setup:**
```
Method: POST
URL: {{base_url}}/users
Headers:
  Authorization: Bearer {{employee_token}}
  Content-Type: application/json
```

**Request Body:**
```json
{
  "username": "unauthorizeduser",
  "role": "MANAGER"
}
```

**Expected Response:**
- Status: `403 Forbidden`
- Body:
```json
{
  "error": {
    "code": "AUTHORIZATION_ERROR",
    "message": "Insufficient permissions",
    "details": "ADMIN role required to access user management endpoints"
  }
}
```

---

## Complete Test Scenarios

### Validation Error Tests

#### Test 12: Missing Required Fields
```
Method: POST
URL: {{base_url}}/users
Headers:
  Authorization: Bearer {{admin_token}}
  Content-Type: application/json
Body:
{
  "role": "MANAGER"
}
```
**Expected:** `400 Bad Request` - Username required

#### Test 13: Invalid Role Value
```
Method: POST
URL: {{base_url}}/users
Headers:
  Authorization: Bearer {{admin_token}}
  Content-Type: application/json
Body:
{
  "username": "testuser",
  "role": "CEO"
}
```
**Expected:** `400 Bad Request` - Invalid role

#### Test 14: Attempt to Modify Immutable Fields
```
Method: PUT
URL: {{base_url}}/users/{{user_id}}
Headers:
  Authorization: Bearer {{admin_token}}
  Content-Type: application/json
Body:
{
  "id": "different-id",
  "username": "newname"
}
```
**Expected:** `400 Bad Request` - Cannot modify immutable field

### Resource Not Found Tests

#### Test 15: Get Non-existent User
```
Method: GET
URL: {{base_url}}/users/non-existent-id
Headers:
  Authorization: Bearer {{admin_token}}
```
**Expected:** `404 Not Found`

#### Test 16: Update Non-existent User
```
Method: PUT
URL: {{base_url}}/users/non-existent-id
Headers:
  Authorization: Bearer {{admin_token}}
  Content-Type: application/json
Body:
{
  "username": "newname"
}
```
**Expected:** `404 Not Found`

---

## Troubleshooting

### Common Issues and Solutions

#### 🔴 401 Unauthorized Errors
**Symptoms:** All requests return 401
**Solutions:**
1. Check if JWT token is valid and not expired
2. Verify Authorization header format: `Bearer {token}`
3. Generate fresh tokens: `node generate-test-tokens.js`
4. Ensure no extra spaces in the token

#### 🟡 403 Forbidden Errors
**Symptoms:** Valid token but access denied
**Solutions:**
1. Verify you're using ADMIN token for user operations
2. Check token payload has `"role": "ADMIN"`
3. Decode token at jwt.io to verify claims

#### 🔵 404 Not Found Errors
**Symptoms:** Endpoints not found
**Solutions:**
1. Verify server is running: `http://localhost:3000/health`
2. Check endpoint URLs are correct
3. Ensure user ID exists for GET/PUT/DELETE operations

#### 🟠 400 Bad Request Errors
**Symptoms:** Validation failures
**Solutions:**
1. Check request body JSON format
2. Verify required fields are present
3. Ensure field values match validation rules
4. Check Content-Type header is `application/json`

#### 🟣 Server Connection Errors
**Symptoms:** Cannot connect to server
**Solutions:**
1. Start server: `npm run dev`
2. Check server is running on port 3000
3. Verify no firewall blocking localhost:3000

### Debug Tips

#### View Token Payload
1. Copy your JWT token (without "Bearer ")
2. Go to https://jwt.io
3. Paste token in "Encoded" section
4. Verify payload has correct role and expiration

#### Check Server Logs
Monitor the terminal where you ran `npm run dev` for:
- Request logs
- Error messages
- Authentication failures

#### Postman Console
1. Open Postman Console (View → Show Postman Console)
2. Monitor request/response details
3. Check for network errors

---

## Success Criteria Checklist

### ✅ Authentication Tests
- [ ] Health check works without authentication
- [ ] ADMIN token allows all operations
- [ ] Missing token returns 401
- [ ] Invalid token returns 401
- [ ] Malformed Authorization header returns 401

### ✅ Authorization Tests  
- [ ] MANAGER token returns 403 for user operations
- [ ] EMPLOYEE token returns 403 for user operations
- [ ] Only ADMIN role can access user endpoints

### ✅ CRUD Operations
- [ ] Create user returns 201 with valid data
- [ ] Get user by ID returns 200 with user data
- [ ] List users returns 200 with pagination
- [ ] Update user returns 200 with updated data
- [ ] Delete user returns 204 (no content)

### ✅ Validation Tests
- [ ] Missing username returns 400
- [ ] Invalid role returns 400
- [ ] Attempt to modify ID returns 400
- [ ] Attempt to modify client_id returns 400

### ✅ Error Handling
- [ ] Non-existent user ID returns 404
- [ ] All error responses follow standard format
- [ ] Proper HTTP status codes for all scenarios

---

## 🎯 Next Steps

1. **Import Collection**: Use `User-CRUD-API-Postman-Collection.json` for automated testing
2. **Run Collection**: Use Postman Collection Runner for batch testing
3. **CI/CD Integration**: Export collection for automated testing pipelines
4. **Performance Testing**: Add load testing scenarios
5. **Documentation**: Generate API documentation from Postman collection

---

**Happy Testing! 🚀**

For additional help, check:
- `POSTMAN-TESTING-GUIDE.md` - Quick reference guide
- `auth-spec.yaml` - OpenAPI specification
- `.kiro/specs/user-crud-api/` - Requirements and design documents
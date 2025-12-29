# User CRUD API Postman Collection v3.0 Guide

## 🚀 **Complete Collection Features**

### ✅ **All CRUD Endpoints Covered:**
- **POST /users** - Create new user
- **GET /users** - List users with pagination
- **GET /users/{id}** - Get specific user
- **PUT /users/{id}** - Update user
- **DELETE /users/{id}** - Delete user (sets status to DELETED)

### 🔐 **Authorization Setup:**
- **Collection-level Bearer Token**: Uses `{{ADMIN_JWT}}` by default
- **Environment Variables**:
  - `ADMIN_JWT` - Full access within tenant-a
  - `MANAGER_JWT` - Limited access within tenant-a
  - `EMPLOYEE_JWT` - Read-only access within tenant-a
  - `TENANT_B_ADMIN_JWT` - For cross-tenant ABAC testing

### 🧪 **Test Scenarios Included:**

#### **Positive Scenarios (P-1 to P-5):**
- ✅ P-1: POST /users (ADMIN) → 201
- ✅ P-2: GET /users/{id} (ADMIN) → 200
- ✅ P-3: GET /users (ADMIN) → 200
- ✅ P-4: PUT /users/{id} (ADMIN) → 200
- ✅ P-5: DELETE /users/{id} (ADMIN) → 204

#### **Security Scenarios:**
- ✅ S-1: GET /users (MANAGER) → 200 (within tenant)
- ✅ S-2: POST /users (EMPLOYEE) → 403
- ✅ S-3: GET /users without token → 401

#### **Validation Scenarios:**
- ✅ V-1: POST /users missing username → 400

#### **Business Rule Scenarios:**
- ✅ BR-1: MANAGER creates ADMIN → 422

#### **ABAC Scenarios:**
- ✅ ABAC-1: Cross-tenant access → 403/404

#### **Lifecycle Scenarios:**
- ✅ LIFECYCLE-1: Invalid state transition → 409

### 📋 **Test Scripts Features:**

#### **HTTP Status Code Validation:**
- Validates expected status codes for each scenario
- Handles multiple acceptable codes (e.g., 403/404 for ABAC)

#### **Response Schema Validation:**
- Validates all required fields: `id`, `username`, `role`, `client_id`, `status`
- Checks timestamps: `created_at`, `updated_at`
- Validates pagination metadata for list endpoints

#### **Collection Variables:**
- `created_user_id` - Stores user ID from P-1 for chained requests
- `tenant_b_user_id` - Stores tenant B user ID for ABAC testing
- Dynamic timestamps for unique usernames

#### **Error Response Validation:**
- Validates error response format with `code`, `message`, `details`
- Checks specific error codes: `VALIDATION_ERROR`, `BUSINESS_RULE_VIOLATION`, etc.

## 🎯 **How to Use:**

### **1. Import Collection:**
```bash
# Import User-CRUD-API-Postman-Collection-v2.json into Postman
```

### **2. Set Environment Variables:**
- `base_url`: `http://localhost:3001`
- JWT tokens are pre-configured in collection variables

### **3. Run Collection:**
- **Full Collection**: Run all tests end-to-end
- **Individual Folders**: Run specific test categories
- **Single Requests**: Test individual endpoints

### **4. View Results:**
- All tests include comprehensive assertions
- Error responses are logged to console
- Collection variables track state between requests

## 🔑 **Pre-configured JWT Tokens:**

### **Tenant A (Primary):**
- **ADMIN_JWT**: Full access within tenant-a
- **MANAGER_JWT**: Limited access within tenant-a  
- **EMPLOYEE_JWT**: Read-only access within tenant-a

### **Tenant B (ABAC Testing):**
- **TENANT_B_ADMIN_JWT**: For cross-tenant access denial testing

## ✅ **Collection is Fully Runnable:**
- No manual changes required
- All requests are properly configured
- Chained requests use collection variables
- Comprehensive test coverage for all scenarios
- Ready for CI/CD integration

The collection provides complete test coverage for the enhanced User CRUD API with ABAC enforcement, user lifecycle management, and business rule validation!
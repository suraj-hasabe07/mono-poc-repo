# Authentication Tokens Reference Guide

## 🔑 Fresh JWT Tokens (Generated: December 15, 2025)

All tokens are valid for **24 hours** from generation time.

### 🏢 TENANT A TOKENS (Primary Tenant)

#### ADMIN Token (Full Access)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLWEiLCJyb2xlIjoiQURNSU4iLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYSIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.XJeSrkDYHksycbcID_w4pPrpPbrvdME9uBHSweO9F3o
```
**User ID:** `admin-a`  
**Role:** `ADMIN`  
**Tenant:** `tenant-a`  
**Permissions:** Full CRUD access to all users in tenant-a

#### MANAGER Token (Limited Access)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Im1hbmFnZXItYSIsInJvbGUiOiJNQU5BR0VSIiwiY2xpZW50X2lkIjoidGVuYW50LWEiLCJpYXQiOjE3NjU3ODMyMDUsImV4cCI6MTc2NTg2OTYwNX0.XejMmhT8UzhqHe-s4JzIXBIl1xJnkmL9c7ZVkacVaFM
```
**User ID:** `manager-a`  
**Role:** `MANAGER`  
**Tenant:** `tenant-a`  
**Permissions:** Can read users, create EMPLOYEE/MANAGER users, cannot create ADMIN users

#### EMPLOYEE Token (Read-Only)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImVtcGxveWVlLWEiLCJyb2xlIjoiRU1QTE9ZRUUiLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYSIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.kUoYsqsMrLoWhjpIMCdLznW91l5DVgfOtrBex2gfISc
```
**User ID:** `employee-a`  
**Role:** `EMPLOYEE`  
**Tenant:** `tenant-a`  
**Permissions:** Read-only access to users in tenant-a

### 🏢 TENANT B TOKENS (For ABAC Testing)

#### ADMIN Token (Tenant B)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLWIiLCJyb2xlIjoiQURNSU4iLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYiIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.Dl6y2zRwptm1nrhi-SbIFcpqUG3AmLDbBwj-OBT8KGg
```
**User ID:** `admin-b`  
**Role:** `ADMIN`  
**Tenant:** `tenant-b`  
**Permissions:** Full CRUD access to users in tenant-b only

#### MANAGER Token (Tenant B)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Im1hbmFnZXItYiIsInJvbGUiOiJNQU5BR0VSIiwiY2xpZW50X2lkIjoidGVuYW50LWIiLCJpYXQiOjE3NjU3ODMyMDUsImV4cCI6MTc2NTg2OTYwNX0.H3cF1Cj-EbnVRJbBXJEOJWN6M0-zXtYEjCletroTehU
```
**User ID:** `manager-b`  
**Role:** `MANAGER`  
**Tenant:** `tenant-b`  
**Permissions:** Limited access to users in tenant-b only

#### EMPLOYEE Token (Tenant B)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImVtcGxveWVlLWIiLCJyb2xlIjoiRU1QTE9ZRUUiLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYiIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.WqY9aHmlIO0UWPlgoap6nY0lROzGdqxc9Oxd8CeVgro
```
**User ID:** `employee-b`  
**Role:** `EMPLOYEE`  
**Tenant:** `tenant-b`  
**Permissions:** Read-only access to users in tenant-b only

### ⏰ EXPIRED TOKEN (For 401 Testing)
```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImV4cGlyZWQtYWRtaW4tdXNlciIsInJvbGUiOiJBRE1JTiIsImNsaWVudF9pZCI6InRlbmFudC1hIiwiaWF0IjoxNzY1NzgzMjA1LCJleHAiOjE3NjU3Nzk2MDV9.TFGmBo-DY3u3t-h_EoGkytZlarpxXJL6IQH3ij2thb0
```
**User ID:** `expired-admin-user`  
**Role:** `ADMIN`  
**Tenant:** `tenant-a`  
**Status:** **EXPIRED** (for testing 401 responses)

## 📋 Postman Collection Variables

### Updated Collections:
1. **`User-CRUD-API-Postman-Collection-FIXED.json`** - Updated with fresh tokens
2. **`User-CRUD-API-Postman-Collection-LATEST.json`** - Comprehensive collection with all tokens

### Collection Variables (Set in Postman):
```json
{
  "ADMIN_JWT": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLWEiLCJyb2xlIjoiQURNSU4iLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYSIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.XJeSrkDYHksycbcID_w4pPrpPbrvdME9uBHSweO9F3o",
  "MANAGER_JWT": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6Im1hbmFnZXItYSIsInJvbGUiOiJNQU5BR0VSIiwiY2xpZW50X2lkIjoidGVuYW50LWEiLCJpYXQiOjE3NjU3ODMyMDUsImV4cCI6MTc2NTg2OTYwNX0.XejMmhT8UzhqHe-s4JzIXBIl1xJnkmL9c7ZVkacVaFM",
  "EMPLOYEE_JWT": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImVtcGxveWVlLWEiLCJyb2xlIjoiRU1QTE9ZRUUiLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYSIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.kUoYsqsMrLoWhjpIMCdLznW91l5DVgfOtrBex2gfISc",
  "TENANT_B_ADMIN_JWT": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLWIiLCJyb2xlIjoiQURNSU4iLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYiIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.Dl6y2zRwptm1nrhi-SbIFcpqUG3AmLDbBwj-OBT8KGg",
  "EXPIRED_JWT": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImV4cGlyZWQtYWRtaW4tdXNlciIsInJvbGUiOiJBRE1JTiIsImNsaWVudF9pZCI6InRlbmFudC1hIiwiaWF0IjoxNzY1NzgzMjA1LCJleHAiOjE3NjU3Nzk2MDV9.TFGmBo-DY3u3t-h_EoGkytZlarpxXJL6IQH3ij2thb0"
}
```

## 🔧 Usage Instructions

### 1. For Manual Testing (curl/Postman):
```bash
# Example with ADMIN token
curl -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6ImFkbWluLWEiLCJyb2xlIjoiQURNSU4iLCJjbGllbnRfaWQiOiJ0ZW5hbnQtYSIsImlhdCI6MTc2NTc4MzIwNSwiZXhwIjoxNzY1ODY5NjA1fQ.XJeSrkDYHksycbcID_w4pPrpPbrvdME9uBHSweO9F3o" \
  http://localhost:3001/users
```

### 2. For Postman Collections:
1. Import either `User-CRUD-API-Postman-Collection-FIXED.json` or `User-CRUD-API-Postman-Collection-LATEST.json`
2. The tokens are already configured as collection variables
3. Run "SETUP: Seed Initial Users" first
4. Execute tests in order

### 3. For Automated Testing:
All tokens are embedded in the collection files and will be used automatically.

## 🔒 Security Features Tested

### Authentication (401 Tests):
- ❌ **No Token**: Access without Authorization header
- ❌ **Expired Token**: Access with expired JWT
- ❌ **Invalid Token**: Malformed or invalid JWT

### Authorization (403 Tests):
- ❌ **Role Restrictions**: EMPLOYEE cannot create users
- ❌ **Business Rules**: MANAGER cannot create ADMIN users

### ABAC (404 Tests):
- ❌ **Cross-Tenant Access**: Users from tenant-a cannot access tenant-b users
- ✅ **Same-Tenant Access**: Users can access resources in their own tenant

### Validation (400 Tests):
- ❌ **Missing Fields**: Required fields like username
- ❌ **Invalid States**: Cannot create users with DELETED status

## 🚀 Quick Start

1. **Start Server**: `$env:PORT=3001; npm run dev`
2. **Import Collection**: Use `User-CRUD-API-Postman-Collection-LATEST.json`
3. **Run Setup**: Execute "SETUP-1: Seed Initial Users"
4. **Run Tests**: Execute the collection or individual folders

All tokens are fresh and valid for 24 hours. The collections are ready to use immediately!
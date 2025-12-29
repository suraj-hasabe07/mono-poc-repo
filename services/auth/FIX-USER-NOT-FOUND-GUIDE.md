# Fix "USER_NOT_FOUND" Error Guide

## 🚨 Problem
You're getting this error: `{"code": "USER_NOT_FOUND","message": "User with id 3cc86411-d7dd-40f3-9c26-eb7172023101 not found"}`

## 🔍 Root Cause
The error occurs because:
1. **User IDs are dynamically generated** - They change every time you create users
2. **Database resets** - When you restart the server, all users are lost (in-memory database)
3. **Tests run out of order** - ABAC tests try to access users that don't exist yet
4. **Collection variables not set** - User IDs from previous tests aren't being stored properly

## ✅ Solution: Use the FINAL Collection

### Step 1: Import the Fixed Collection
Use `User-CRUD-API-Postman-Collection-FINAL.json` - this collection:
- ✅ Creates test users dynamically
- ✅ Stores user IDs in collection variables
- ✅ Uses the stored IDs for ABAC tests
- ✅ Has proper setup sequence

### Step 2: Run Tests in Correct Order
**CRITICAL:** You MUST run the SETUP tests first:

1. **🔧 SETUP (RUN FIRST)**
   - `SETUP-1: Seed Initial Users` - Creates admin/manager/employee users
   - `SETUP-2: Create Test User in Tenant A` - Creates user for ABAC testing
   - `SETUP-3: Create Test User in Tenant B` - Creates user for ABAC testing

2. **🔒 SECURITY TESTS** - Run S2, S3, S4
3. **🚫 BUSINESS RULE TESTS** - Run BR1
4. **🏢 ABAC TESTS** - Run ABAC-1, ABAC-2, ABAC-3

### Step 3: Check Collection Variables
After running SETUP tests, verify these variables are set:
- `tenant_a_user_id` - Should contain a UUID
- `tenant_b_user_id` - Should contain a UUID

## 🔧 Manual Fix for Existing Collection

If you want to fix your current collection:

### Option A: Use Known User IDs
Replace the dynamic user ID with a known seeded user ID:
```
Instead of: {{tenant_a_user_id}}
Use: admin-a
```

### Option B: Add Setup Steps
Add these requests before your ABAC tests:

1. **Create Tenant A User:**
```json
POST {{base_url}}/users
Authorization: Bearer {{ADMIN_JWT}}
Body: {
  "username": "test_user_a",
  "role": "EMPLOYEE", 
  "status": "ACTIVE"
}
```

2. **Create Tenant B User:**
```json
POST {{base_url}}/users  
Authorization: Bearer {{TENANT_B_ADMIN_JWT}}
Body: {
  "username": "test_user_b",
  "role": "EMPLOYEE",
  "status": "ACTIVE" 
}
```

3. **Store IDs in Test Scripts:**
```javascript
// In test script for user creation:
const response = pm.response.json();
pm.collectionVariables.set('tenant_a_user_id', response.id);
```

## 🎯 ABAC Test Token Usage

For your reference, here's which token to use for each ABAC test:

| Test | Token | Purpose | Expected Result |
|------|-------|---------|----------------|
| **ABAC-1** | `{{TENANT_B_ADMIN_JWT}}` | Tenant B trying to access Tenant A user | 404 (Cross-tenant denied) |
| **ABAC-2** | `{{ADMIN_JWT}}` | Tenant A trying to access Tenant B user | 404 (Cross-tenant denied) |
| **ABAC-3** | `{{TENANT_B_ADMIN_JWT}}` | Tenant B accessing Tenant B user | 200 (Same tenant allowed) |

## 🚀 Quick Fix Steps

1. **Import** `User-CRUD-API-Postman-Collection-FINAL.json`
2. **Run** the entire "🔧 SETUP (RUN FIRST)" folder
3. **Verify** collection variables are set (check Console output)
4. **Run** individual test folders in order
5. **Check** that ABAC-3 returns 200 OK

## 🔍 Debugging Tips

### Check Collection Variables:
In Postman, go to your collection → Variables tab and verify:
- `tenant_a_user_id` has a UUID value
- `tenant_b_user_id` has a UUID value

### Check Console Output:
Look for these messages in the Postman Console:
```
✅ SETUP-2: Tenant A user ID: [some-uuid]
✅ SETUP-3: Tenant B user ID: [some-uuid]
```

### Verify Server State:
Test that users exist:
```bash
# Check Tenant A users
curl -H "Authorization: Bearer [ADMIN_JWT]" http://localhost:3001/users

# Check Tenant B users  
curl -H "Authorization: Bearer [TENANT_B_ADMIN_JWT]" http://localhost:3001/users
```

## ✅ Expected Results After Fix

- **S2**: 403 Forbidden ✓
- **S3**: 401 Unauthorized ✓  
- **S4**: 401 Unauthorized ✓
- **BR1**: 422 Unprocessable Entity ✓
- **ABAC-1**: 404 Not Found ✓
- **ABAC-2**: 404 Not Found ✓
- **ABAC-3**: 200 OK ✓

The FINAL collection handles all these issues automatically!
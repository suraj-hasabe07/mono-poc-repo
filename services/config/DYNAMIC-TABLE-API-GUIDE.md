# Dynamic Table Creation API Guide

This guide shows you how to create schemas that automatically generate database tables and then insert data into those tables.

## 🚀 Quick Start

### Step 1: Start the Server
```bash
npm run dev
```
Server will be available at `http://localhost:3000`

### Step 2: Create Schema with Table
Use the `?createTable=true` parameter to automatically create a database table.

### Step 3: Insert Data
Use the data insertion API to add records to your generated table.

## 📋 Complete API Examples

### 1. Create Customer Schema with Table

**API Call:**
```bash
curl -X POST "http://localhost:3000/schemas?createTable=true&insertSampleData=true" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Customer",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "first_name": {
          "type": "string",
          "maxLength": 100
        },
        "last_name": {
          "type": "string",
          "maxLength": 100
        },
        "email": {
          "type": "string",
          "format": "email",
          "maxLength": 255
        },
        "phone": {
          "type": "string",
          "maxLength": 20
        },
        "age": {
          "type": "integer",
          "minimum": 0,
          "maximum": 150
        },
        "is_active": {
          "type": "boolean"
        },
        "registration_date": {
          "type": "string",
          "format": "date-time"
        },
        "address": {
          "type": "object",
          "properties": {
            "street": {"type": "string"},
            "city": {"type": "string"},
            "country": {"type": "string"}
          }
        },
        "tags": {
          "type": "array",
          "items": {"type": "string"}
        }
      },
      "required": ["first_name", "last_name", "email"]
    },
    "metadata": {
      "description": "Customer management schema",
      "author": "API Developer",
      "tags": ["crm", "customer"]
    }
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Customer",
    "version": "1.0.0",
    "schema_definition": { ... },
    "created_at": "2025-12-11T10:00:00Z",
    "updated_at": "2025-12-11T10:00:00Z"
  },
  "tableCreated": true,
  "message": "Schema created and table 'Customer' is ready for data"
}
```

**What Happens:**
1. Schema stored in `business_object_schemas` table
2. New `customer` table created with columns:
   - `id` (UUID PRIMARY KEY)
   - `first_name` (VARCHAR(100) NOT NULL)
   - `last_name` (VARCHAR(100) NOT NULL)
   - `email` (VARCHAR(255) NOT NULL)
   - `phone` (VARCHAR(20))
   - `age` (INTEGER)
   - `is_active` (BOOLEAN)
   - `registration_date` (TIMESTAMP WITH TIME ZONE)
   - `address` (JSONB)
   - `tags` (JSONB)
   - `created_at` (TIMESTAMP WITH TIME ZONE)
   - `updated_at` (TIMESTAMP WITH TIME ZONE)
3. Sample data inserted automatically

### 2. Insert Customer Data

**API Call:**
```bash
curl -X POST http://localhost:3000/schemas/Customer/data \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "John",
    "last_name": "Doe",
    "email": "john.doe@example.com",
    "phone": "+1-555-0123",
    "age": 30,
    "is_active": true,
    "registration_date": "2025-12-11T10:00:00Z",
    "address": {
      "street": "123 Main St",
      "city": "New York",
      "country": "USA"
    },
    "tags": ["premium", "verified"]
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "schemaName": "Customer",
    "insertedData": {
      "first_name": "John",
      "last_name": "Doe",
      "email": "john.doe@example.com",
      "phone": "+1-555-0123",
      "age": 30,
      "is_active": true,
      "registration_date": "2025-12-11T10:00:00Z",
      "address": {
        "street": "123 Main St",
        "city": "New York",
        "country": "USA"
      },
      "tags": ["premium", "verified"]
    }
  },
  "message": "Data inserted into Customer table"
}
```

### 3. Insert More Customer Records

**Insert Customer 2:**
```bash
curl -X POST http://localhost:3000/schemas/Customer/data \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Jane",
    "last_name": "Smith",
    "email": "jane.smith@example.com",
    "phone": "+1-555-0456",
    "age": 28,
    "is_active": true,
    "registration_date": "2025-12-11T11:00:00Z",
    "address": {
      "street": "456 Oak Ave",
      "city": "Los Angeles",
      "country": "USA"
    },
    "tags": ["new", "trial"]
  }'
```

**Insert Customer 3:**
```bash
curl -X POST http://localhost:3000/schemas/Customer/data \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Bob",
    "last_name": "Johnson",
    "email": "bob.johnson@example.com",
    "age": 45,
    "is_active": false,
    "registration_date": "2025-12-10T15:30:00Z",
    "address": {
      "street": "789 Pine St",
      "city": "Chicago",
      "country": "USA"
    },
    "tags": ["inactive"]
  }'
```

### 4. Query Customer Data

**Get All Customers:**
```bash
curl http://localhost:3000/schemas/Customer/data
```

**Filter by Active Status:**
```bash
curl "http://localhost:3000/schemas/Customer/data?is_active=true"
```

**Filter by Age:**
```bash
curl "http://localhost:3000/schemas/Customer/data?age=30"
```

**Expected Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "first_name": "John",
      "last_name": "Doe",
      "email": "john.doe@example.com",
      "phone": "+1-555-0123",
      "age": 30,
      "is_active": true,
      "registration_date": "2025-12-11T10:00:00Z",
      "address": {
        "street": "123 Main St",
        "city": "New York",
        "country": "USA"
      },
      "tags": ["premium", "verified"],
      "created_at": "2025-12-11T10:00:00Z",
      "updated_at": "2025-12-11T10:00:00Z"
    }
  ],
  "count": 1,
  "schemaName": "Customer"
}
```

## 🏪 Product Schema Example

### 1. Create Product Schema with Table

```bash
curl -X POST "http://localhost:3000/schemas?createTable=true" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Product",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "name": {
          "type": "string",
          "maxLength": 255
        },
        "description": {
          "type": "string"
        },
        "price": {
          "type": "number",
          "minimum": 0
        },
        "category": {
          "type": "string",
          "maxLength": 100
        },
        "sku": {
          "type": "string",
          "maxLength": 50
        },
        "in_stock": {
          "type": "boolean"
        },
        "stock_quantity": {
          "type": "integer",
          "minimum": 0
        },
        "weight": {
          "type": "number",
          "minimum": 0
        },
        "dimensions": {
          "type": "object",
          "properties": {
            "length": {"type": "number"},
            "width": {"type": "number"},
            "height": {"type": "number"}
          }
        },
        "tags": {
          "type": "array",
          "items": {"type": "string"}
        },
        "launch_date": {
          "type": "string",
          "format": "date"
        }
      },
      "required": ["name", "price", "category", "sku"]
    }
  }'
```

### 2. Insert Product Data

```bash
curl -X POST http://localhost:3000/schemas/Product/data \
  -H "Content-Type: application/json" \
  -d '{
    "name": "MacBook Pro 16-inch",
    "description": "High-performance laptop for professionals",
    "price": 2499.99,
    "category": "Electronics",
    "sku": "MBP16-2024-001",
    "in_stock": true,
    "stock_quantity": 25,
    "weight": 2.1,
    "dimensions": {
      "length": 35.57,
      "width": 24.59,
      "height": 1.68
    },
    "tags": ["laptop", "apple", "professional"],
    "launch_date": "2024-11-01"
  }'
```

```bash
curl -X POST http://localhost:3000/schemas/Product/data \
  -H "Content-Type: application/json" \
  -d '{
    "name": "iPhone 15 Pro",
    "description": "Latest iPhone with titanium design",
    "price": 999.99,
    "category": "Electronics",
    "sku": "IPH15P-2024-001",
    "in_stock": true,
    "stock_quantity": 50,
    "weight": 0.187,
    "dimensions": {
      "length": 14.67,
      "width": 7.09,
      "height": 0.83
    },
    "tags": ["smartphone", "apple", "5g"],
    "launch_date": "2024-09-15"
  }'
```

## 📊 Order Schema Example

### 1. Create Order Schema

```bash
curl -X POST "http://localhost:3000/schemas?createTable=true" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Order",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "order_number": {
          "type": "string",
          "maxLength": 50
        },
        "customer_email": {
          "type": "string",
          "format": "email"
        },
        "status": {
          "type": "string",
          "enum": ["pending", "confirmed", "shipped", "delivered", "cancelled"]
        },
        "total_amount": {
          "type": "number",
          "minimum": 0
        },
        "currency": {
          "type": "string",
          "maxLength": 3
        },
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "product_sku": {"type": "string"},
              "quantity": {"type": "integer"},
              "unit_price": {"type": "number"}
            }
          }
        },
        "shipping_address": {
          "type": "object",
          "properties": {
            "street": {"type": "string"},
            "city": {"type": "string"},
            "state": {"type": "string"},
            "zip_code": {"type": "string"},
            "country": {"type": "string"}
          }
        },
        "order_date": {
          "type": "string",
          "format": "date-time"
        },
        "notes": {
          "type": "string"
        }
      },
      "required": ["order_number", "customer_email", "status", "total_amount", "currency"]
    }
  }'
```

### 2. Insert Order Data

```bash
curl -X POST http://localhost:3000/schemas/Order/data \
  -H "Content-Type: application/json" \
  -d '{
    "order_number": "ORD-2025-001",
    "customer_email": "john.doe@example.com",
    "status": "confirmed",
    "total_amount": 3499.98,
    "currency": "USD",
    "items": [
      {
        "product_sku": "MBP16-2024-001",
        "quantity": 1,
        "unit_price": 2499.99
      },
      {
        "product_sku": "IPH15P-2024-001",
        "quantity": 1,
        "unit_price": 999.99
      }
    ],
    "shipping_address": {
      "street": "123 Main St",
      "city": "New York",
      "state": "NY",
      "zip_code": "10001",
      "country": "USA"
    },
    "order_date": "2025-12-11T10:30:00Z",
    "notes": "Express shipping requested"
  }'
```

## 🔍 Utility APIs

### Check Table Status

```bash
curl http://localhost:3000/schemas/Customer/table/status
```

**Response:**
```json
{
  "success": true,
  "data": {
    "schemaName": "Customer",
    "hasTable": true,
    "tableName": "customer"
  }
}
```

### Create Table for Existing Schema

If you have a schema but no table:

```bash
curl -X POST http://localhost:3000/schemas/{schema-id}/table
```

### Query with SQL (Direct Database Access)

You can also query the generated tables directly:

```sql
-- Connect to database
psql -h localhost -p 5432 -U postgres -d dynamic_schema_management

-- Query customer table
SELECT * FROM customer WHERE is_active = true;

-- Query products by category
SELECT name, price, stock_quantity FROM product WHERE category = 'Electronics';

-- Query orders with JSON operations
SELECT 
  order_number, 
  customer_email, 
  total_amount,
  jsonb_array_length(items) as item_count
FROM "order" 
WHERE status = 'confirmed';
```

## 🚨 Important Notes

1. **Table Names**: Schema names are converted to lowercase and sanitized (e.g., "Customer" becomes "customer")

2. **Column Types**: JSON schema types are mapped to PostgreSQL types:
   - `string` → `TEXT` or `VARCHAR(n)`
   - `number` → `NUMERIC`
   - `integer` → `INTEGER` or `BIGINT`
   - `boolean` → `BOOLEAN`
   - `object` → `JSONB`
   - `array` → `JSONB`

3. **Required Fields**: Fields marked as `required` become `NOT NULL` columns

4. **Automatic Fields**: Every table gets:
   - `id` (UUID primary key)
   - `created_at` (timestamp)
   - `updated_at` (timestamp with auto-update trigger)

5. **Indexes**: Automatic indexes are created on:
   - Required string fields
   - `created_at` field
   - JSONB fields (GIN indexes)

## 🎯 Summary

This API allows you to:
1. ✅ Create JSON schemas that automatically generate database tables
2. ✅ Insert structured data into those tables
3. ✅ Query data with filtering
4. ✅ Maintain both schema registry and actual data storage
5. ✅ Get full PostgreSQL performance with JSONB flexibility

Perfect for dynamic, multi-tenant applications where you need both schema flexibility and data storage performance!
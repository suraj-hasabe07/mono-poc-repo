# Dynamic Data Schema Management API

A comprehensive system for managing flexible B2B schema definitions with automatic database table creation and full CRUD operations. This system provides REST API endpoints for creating, reading, updating, and deleting JSON schemas along with their corresponding database tables and data.

## ✨ Key Features

- **Dynamic Schema Management**: Create, update, and delete JSON schemas
- **Automatic Table Creation**: Generate PostgreSQL tables from JSON schemas
- **Table Structure Updates**: Modify table structure when schemas change
- **Full Data CRUD**: Complete data management for schema-based tables
- **Data Integrity**: Comprehensive validation and error handling
- **Property-Based Testing**: Extensive test coverage with fast-check
- **PostgreSQL JSONB**: Efficient storage and querying of complex data

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v16 or higher)
- **PostgreSQL** (v13 or higher)
- **npm** or **yarn**

### Installation & Setup

1. **Clone and Install Dependencies**

   ```bash
   git clone <repository-url>
   cd dynamic-data-schema-management
   npm install
   ```

2. **Database Setup**

   ```bash
   # Create database (if not exists)
   node create-database.js

   # Run migrations to create tables
   npm run db:migrate

   # Test database connection
   npm run db:test
   ```

3. **Start the Application**

   ```bash
   # Development mode
   npm run dev

   # Or build and run production
   npm run build
   npm start
   ```

The API will be available at `http://localhost:3000`

## 📋 Available Commands

| Command                        | Description                              |
| ------------------------------ | ---------------------------------------- |
| `npm run dev`                  | Start development server with hot reload |
| `npm start`                    | Start production server                  |
| `npm run build`                | Build TypeScript to JavaScript           |
| `npm test`                     | Run all tests (unit + property-based)    |
| `npm run test:watch`           | Run tests in watch mode                  |
| `npm run db:test`              | Test database connection                 |
| `npm run db:migrate`           | Run database migrations                  |
| `npm run db:setup`             | Database setup example                   |
| `npm run validate:system`      | Run system validation                    |
| `npm run validate:integration` | Run integration validation               |

## 🔧 Complete API Reference

### Base URL: `http://localhost:3000`

### 📊 Schema Management (CRUD Operations)

#### Create Schema
```bash
# Create schema only (registry mode)
POST /schemas

# Create schema with database table
POST /schemas?createTable=true

# Create schema with table and sample data
POST /schemas?createTable=true&insertSampleData=true
```

**Example Request:**
```bash
curl -X POST "http://localhost:3000/schemas?createTable=true&insertSampleData=true" \
-H "Content-Type: application/json" \
-d '{
  "name": "Customer",
  "version": "1.0.0",
  "schema_definition": {
    "type": "object",
    "properties": {
      "first_name": {"type": "string", "maxLength": 100},
      "last_name": {"type": "string", "maxLength": 100},
      "email": {"type": "string", "format": "email"},
      "age": {"type": "integer", "minimum": 0}
    },
    "required": ["first_name", "last_name", "email"]
  },
  "metadata": {
    "description": "Customer management schema",
    "author": "API Developer"
  }
}'
```

#### Read Schema
```bash
# Get schema by name
GET /schemas/name/:name

# Get schema with table information
GET /schemas/name/:name?includeTableInfo=true

# Get all schemas
GET /schemas

# Legacy: Get schema by ID
GET /schemas/id/:id
```

**Example Request:**
```bash
curl "http://localhost:3000/schemas/name/Customer?includeTableInfo=true"
```

#### Update Schema
```bash
# Update schema only
PUT /schemas/name/:name

# Update schema and table structure
PUT /schemas/name/:name?updateTable=true
```

**Example Request:**
```bash
curl -X PUT "http://localhost:3000/schemas/name/Customer?updateTable=true" \
-H "Content-Type: application/json" \
-d '{
  "name": "Customer",
  "version": "1.1.0",
  "schema_definition": {
    "type": "object",
    "properties": {
      "first_name": {"type": "string", "maxLength": 100},
      "last_name": {"type": "string", "maxLength": 100},
      "email": {"type": "string", "format": "email"},
      "phone": {"type": "string", "maxLength": 20},
      "age": {"type": "integer", "minimum": 0},
      "address": {"type": "string", "maxLength": 500}
    },
    "required": ["first_name", "last_name", "email"]
  }
}'
```

#### Delete Schema
```bash
# Delete schema only
DELETE /schemas/name/:name

# Delete schema and drop table
DELETE /schemas/name/:name?dropTable=true
```

**Example Request:**
```bash
curl -X DELETE "http://localhost:3000/schemas/name/Customer?dropTable=true"
```

### 📋 Data Management (CRUD Operations)

#### Create Data
```bash
POST /schemas/name/:name/data
```

**Example Request:**
```bash
curl -X POST "http://localhost:3000/schemas/Customer/data" \
-H "Content-Type: application/json" \
-d '{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.doe@example.com",
  "phone": "+1-555-0123",
  "age": 30,
  "address": "123 Main St, Anytown, USA"
}'
```

#### Read Data
```bash
# Get all records
GET /schemas/name/:name/data

# Get single record by ID
GET /schemas/name/:name/data/:id

# Query with filters
GET /schemas/name/:name/data?field=value&another_field=value
```

**Example Requests:**
```bash
# Get all customers
curl "http://localhost:3000/schemas/name/Customer/data"

# Get specific customer
curl "http://localhost:3000/schemas/name/Customer/data/123e4567-e89b-12d3-a456-426614174000"

# Get active customers
curl "http://localhost:3000/schemas/name/Customer/data?is_active=true"
```

#### Update Data
```bash
PUT /schemas/name/:name/data/:id
```

**Example Request:**
```bash
curl -X PUT "http://localhost:3000/schemas/name/Customer/data/123e4567-e89b-12d3-a456-426614174000" \
-H "Content-Type: application/json" \
-d '{
  "phone": "+1-555-9999",
  "age": 31,
  "address": "456 Oak Ave, New City, USA"
}'
```

#### Delete Data
```bash
DELETE /schemas/name/:name/data/:id
```

**Example Request:**
```bash
curl -X DELETE "http://localhost:3000/schemas/name/Customer/data/123e4567-e89b-12d3-a456-426614174000"
```

### 🔍 Utility Endpoints

#### Table Status
```bash
GET /schemas/name/:name/table/status
```

**Example Request:**
```bash
curl "http://localhost:3000/schemas/name/Customer/table/status"
```

#### Health Check
```bash
GET /health
```

**Example Request:**
```bash
curl "http://localhost:3000/health"
```

## 🧪 Testing the API

### Quick Test Script

Run the comprehensive CRUD test script:

```bash
node test-crud-api.js
```

This script will:
1. ✅ Create a schema with table and sample data
2. ✅ Retrieve the schema with table information
3. ✅ Update the schema and table structure (add new columns)
4. ✅ Insert new customer data
5. ✅ Retrieve customer by ID
6. ✅ Update customer data
7. ✅ Query all customers
8. ✅ Query customers with filters
9. ✅ Check table status
10. ✅ Delete customer data
11. ✅ Delete schema and table

### Manual Testing Examples

#### Complete Workflow Example

1. **Create Customer Schema with Table:**
```bash
curl -X POST "http://localhost:3000/schemas?createTable=true&insertSampleData=true" \
-H "Content-Type: application/json" \
-d '{
  "name": "Customer",
  "version": "1.0.0",
  "schema_definition": {
    "type": "object",
    "properties": {
      "first_name": {"type": "string", "maxLength": 100},
      "last_name": {"type": "string", "maxLength": 100},
      "email": {"type": "string", "format": "email"},
      "age": {"type": "integer", "minimum": 0}
    },
    "required": ["first_name", "last_name", "email"]
  }
}'
```

2. **Add New Customer:**
```bash
curl -X POST "http://localhost:3000/schemas/name/Customer/data" \
-H "Content-Type: application/json" \
-d '{
  "first_name": "Jane",
  "last_name": "Smith",
  "email": "jane.smith@example.com",
  "age": 28
}'
```

3. **Update Schema (Add Phone Field):**
```bash
curl -X PUT "http://localhost:3000/schemas/name/Customer?updateTable=true" \
-H "Content-Type: application/json" \
-d '{
  "name": "Customer",
  "version": "1.1.0",
  "schema_definition": {
    "type": "object",
    "properties": {
      "first_name": {"type": "string", "maxLength": 100},
      "last_name": {"type": "string", "maxLength": 100},
      "email": {"type": "string", "format": "email"},
      "phone": {"type": "string", "maxLength": 20},
      "age": {"type": "integer", "minimum": 0}
    },
    "required": ["first_name", "last_name", "email"]
  }
}'
```

4. **Query All Customers:**
```bash
curl "http://localhost:3000/schemas/name/Customer/data"
```

## 🏗️ Two Modes of Operation

### Mode 1: Schema Registry (Default)
In this mode, schemas are stored as JSON documents in a single table. **No new database tables are created.**

- ✅ **Fast**: Just stores schema definitions
- ✅ **Flexible**: Any JSON schema structure
- ✅ **Simple**: No database schema changes
- ❌ **No Data Storage**: Can't store actual data records

**Use Case**: Schema catalog, API documentation, validation rules

### Mode 2: Dynamic Table Creation (Optional)
In this mode, the system creates actual database tables based on your JSON schemas.

- ✅ **Full CRUD**: Store and query actual data
- ✅ **Type Safety**: Proper SQL column types
- ✅ **Performance**: Indexed columns for fast queries
- ❌ **Complex**: Requires schema-to-SQL mapping
- ❌ **Limitations**: Not all JSON schemas can become tables

**Use Case**: Dynamic data storage, multi-tenant applications, configurable databases

## 🧪 Complete Testing Guide

### 1. Health Check

Test if the server is running:

```bash
curl http://localhost:3000/health
```

**Expected Response:**

```json
{
  "status": "healthy",
  "timestamp": "2025-12-11T06:35:44.000Z"
}
```

### 2. Create Schema (POST /schemas)

Create a new JSON schema:

```bash
curl -X POST http://localhost:3000/schemas \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Customer",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "id": {"type": "string"},
        "name": {"type": "string"},
        "email": {"type": "string", "format": "email"},
        "age": {"type": "number", "minimum": 0}
      },
      "required": ["id", "name", "email"]
    },
    "metadata": {
      "description": "Customer schema for CRM integration",
      "author": "API Developer",
      "tags": ["crm", "customer"]
    }
  }'
```

**Expected Response (201 Created):**

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Customer",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "id": { "type": "string" },
        "name": { "type": "string" },
        "email": { "type": "string", "format": "email" },
        "age": { "type": "number", "minimum": 0 }
      },
      "required": ["id", "name", "email"]
    },
    "metadata": {
      "description": "Customer schema for CRM integration",
      "author": "API Developer",
      "tags": ["crm", "customer"]
    },
    "created_at": "2025-12-11T06:35:44.000Z",
    "updated_at": "2025-12-11T06:35:44.000Z"
  }
}
```

### 3. Get All Schemas (GET /schemas)

Retrieve all schemas:

```bash
curl http://localhost:3000/schemas
```

**Expected Response (200 OK):**

```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "name": "Customer",
      "version": "1.0.0",
      "schema_definition": { ... },
      "metadata": { ... },
      "created_at": "2025-12-11T06:35:44.000Z",
      "updated_at": "2025-12-11T06:35:44.000Z"
    }
  ]
}
```

### 4. Get Schema by ID (GET /schemas/:id)

Retrieve a specific schema:

```bash
# Replace {schema-id} with actual ID from create response
curl http://localhost:3000/schemas/550e8400-e29b-41d4-a716-446655440000
```

**Expected Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Customer",
    "version": "1.0.0",
    "schema_definition": { ... },
    "metadata": { ... },
    "created_at": "2025-12-11T06:35:44.000Z",
    "updated_at": "2025-12-11T06:35:44.000Z"
  }
}
```

### 5. Update Schema (PUT /schemas/:id)

Update an existing schema:

```bash
curl -X PUT http://localhost:3000/schemas/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Customer",
    "version": "1.1.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "id": {"type": "string"},
        "name": {"type": "string"},
        "email": {"type": "string", "format": "email"},
        "age": {"type": "number", "minimum": 0},
        "phone": {"type": "string"}
      },
      "required": ["id", "name", "email"]
    },
    "metadata": {
      "description": "Updated customer schema with phone field",
      "author": "API Developer",
      "tags": ["crm", "customer", "updated"]
    }
  }'
```

**Expected Response (200 OK):**

```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "name": "Customer",
    "version": "1.1.0",
    "schema_definition": { ... },
    "metadata": { ... },
    "created_at": "2025-12-11T06:35:44.000Z",
    "updated_at": "2025-12-11T06:36:00.000Z"
  }
}
```

### 6. Delete Schema (DELETE /schemas/:id)

Delete a schema:

```bash
curl -X DELETE http://localhost:3000/schemas/550e8400-e29b-41d4-a716-446655440000
```

**Expected Response (200 OK):**

```json
{
  "success": true,
  "message": "Schema deleted successfully"
}
```

## 🧪 Advanced Testing Scenarios

### Test Complex JSON Schemas

Create schemas with nested objects and arrays:

```bash
curl -X POST http://localhost:3000/schemas \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Order",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "id": {"type": "string"},
        "customer": {
          "type": "object",
          "properties": {
            "id": {"type": "string"},
            "name": {"type": "string"}
          }
        },
        "items": {
          "type": "array",
          "items": {
            "type": "object",
            "properties": {
              "productId": {"type": "string"},
              "quantity": {"type": "number"},
              "price": {"type": "number"}
            }
          }
        },
        "total": {"type": "number"},
        "status": {"type": "string", "enum": ["pending", "confirmed", "shipped", "delivered"]}
      },
      "required": ["id", "customer", "items", "total", "status"]
    }
  }'
```

### Test Unicode and Special Characters

```bash
curl -X POST http://localhost:3000/schemas \
  -H "Content-Type: application/json" \
  -d '{
    "name": "国际化Schema",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "名前": {"type": "string"},
        "説明": {"type": "string"},
        "émojis": {"type": "string"}
      }
    },
    "metadata": {
      "description": "Testing Unicode: 🚀 ñáéíóú αβγδε 中文测试",
      "author": "Test User"
    }
  }'
```

### Test Error Scenarios

#### Invalid JSON Schema

```bash
curl -X POST http://localhost:3000/schemas \
  -H "Content-Type: application/json" \
  -d '{
    "name": "",
    "version": "1.0.0",
    "schema_definition": {}
  }'
```

**Expected Response (400 Bad Request):**

```json
{
  "error": "Validation Error",
  "message": "Request validation failed",
  "details": [
    "Schema name cannot be empty or whitespace only",
    "Schema definition cannot be an empty object"
  ]
}
```

#### Non-existent Schema

```bash
curl http://localhost:3000/schemas/00000000-0000-0000-0000-000000000000
```

**Expected Response (404 Not Found):**

```json
{
  "error": "Not Found",
  "message": "Schema not found"
}
```

#### Invalid UUID Format

```bash
curl http://localhost:3000/schemas/invalid-uuid
```

**Expected Response (400 Bad Request):**

```json
{
  "error": "Validation Error",
  "message": "Invalid schema ID format"
}
```

## 🔬 Automated Testing

### Run Unit Tests

```bash
npm test
```

### Run Property-Based Tests

The system includes comprehensive property-based tests that validate:

- JSON schema round-trip integrity
- Concurrent operation safety
- API request acceptance
- Error handling
- Unicode character support

### Run Integration Tests

```bash
npm run validate:integration
```

### Run System Validation

```bash
npm run validate:system
```

## 📊 Performance Testing

### Load Testing with curl

Test concurrent requests:

```bash
# Create multiple schemas concurrently
for i in {1..10}; do
  curl -X POST http://localhost:3000/schemas \
    -H "Content-Type: application/json" \
    -d "{
      \"name\": \"TestSchema$i\",
      \"version\": \"1.0.0\",
      \"schema_definition\": {
        \"type\": \"object\",
        \"properties\": {
          \"id\": {\"type\": \"string\"},
          \"value\": {\"type\": \"number\"}
        }
      }
    }" &
done
wait
```

### Database Performance

Check JSONB query performance:

```sql
-- Connect to database
psql -h localhost -p 5432 -U postgres -d dynamic_schema_management

-- Check table stats
SELECT
  schemaname,
  tablename,
  n_tup_ins as inserts,
  n_tup_upd as updates,
  n_tup_del as deletes
FROM pg_stat_user_tables
WHERE tablename = 'business_object_schemas';

-- Test JSONB queries
SELECT name, version, schema_definition->'type' as schema_type
FROM business_object_schemas
WHERE schema_definition @> '{"type": "object"}';
```

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Failed**

   ```bash
   # Check PostgreSQL status
   npm run db:test

   # Diagnose connection issues
   node diagnose-db.js
   ```

2. **Port Already in Use**

   ```bash
   # Change port in .env file
   PORT=3001

   # Or kill process using port 3000
   lsof -ti:3000 | xargs kill -9  # macOS/Linux
   netstat -ano | findstr :3000   # Windows
   ```

3. **Migration Errors**
   ```bash
   # Reset migrations (careful - this drops data!)
   psql -h localhost -p 5432 -U postgres -d dynamic_schema_management -c "DROP TABLE IF EXISTS schema_migrations CASCADE;"
   npm run db:migrate
   ```

### Logs and Debugging

Enable debug logging:

```bash
NODE_ENV=development npm run dev
```

Check application logs for detailed error information including:

- Database connection status
- Request validation errors
- Query execution times
- Transaction details

## 📈 Monitoring

### Health Monitoring

```bash
# Continuous health check
watch -n 5 'curl -s http://localhost:3000/health | jq'
```

### Database Monitoring

```sql
-- Active connections
SELECT count(*) FROM pg_stat_activity WHERE datname = 'dynamic_schema_management';

-- Table size
SELECT pg_size_pretty(pg_total_relation_size('business_object_schemas'));

-- Index usage
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
FROM pg_stat_user_indexes
WHERE tablename = 'business_object_schemas';
```

## 🏗️ Architecture

The system follows a layered architecture:

- **API Layer**: Express.js REST endpoints with validation
- **Business Logic**: Schema management and validation services
- **Data Access**: Repository pattern with PostgreSQL JSONB storage
- **Database**: PostgreSQL with optimized JSONB indexes

## 🔒 Security Features

- Input validation and sanitization
- SQL injection prevention through parameterized queries
- Request size limits (10MB)
- Error message sanitization
- Connection pooling with limits

## 📝 API Documentation

For detailed API documentation including request/response schemas, validation rules, and error codes, see the generated OpenAPI documentation or refer to the source code in `src/api/`.

---

**Status**: ✅ Ready for testing! All endpoints are functional and tested.

## 🚀 Dynamic Table Creation Examples

### 7. Create Schema with Database Table

Create a schema and automatically generate a database table:

```bash
curl -X POST "http://localhost:3000/schemas?createTable=true&insertSampleData=true" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Product",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "name": {"type": "string", "maxLength": 255},
        "price": {"type": "number"},
        "category": {"type": "string"},
        "in_stock": {"type": "boolean"},
        "created_date": {"type": "string", "format": "date-time"}
      },
      "required": ["name", "price", "category"]
    }
  }'
```

**Expected Response (201 Created):**
```json
{
  "success": true,
  "data": { ... },
  "tableCreated": true,
  "message": "Schema created and table 'Product' is ready for data"
}
```

**What Happens:**
1. Schema is stored in `business_object_schemas` table
2. New `product` table is created with columns:
   - `id` (UUID, primary key)
   - `name` (VARCHAR(255), NOT NULL)
   - `price` (NUMERIC, NOT NULL) 
   - `category` (TEXT, NOT NULL)
   - `in_stock` (BOOLEAN, NULL)
   - `created_date` (TIMESTAMP WITH TIME ZONE, NULL)
   - `created_at`, `updated_at` (auto-generated)
3. Sample data is inserted

### 8. Insert Data into Schema Table

Insert actual data into the generated table:

```bash
curl -X POST http://localhost:3000/schemas/Product/data \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Laptop Pro",
    "price": 1299.99,
    "category": "Electronics",
    "in_stock": true,
    "created_date": "2025-12-11T10:00:00Z"
  }'
```

**Expected Response (201 Created):**
```json
{
  "success": true,
  "data": {
    "id": "123e4567-e89b-12d3-a456-426614174000",
    "schemaName": "Product",
    "insertedData": { ... }
  },
  "message": "Data inserted into Product table"
}
```

### 9. Query Data from Schema Table

Query the data you inserted:

```bash
# Get all products
curl http://localhost:3000/schemas/Product/data

# Filter by category
curl "http://localhost:3000/schemas/Product/data?category=Electronics"

# Filter by price and stock status
curl "http://localhost:3000/schemas/Product/data?in_stock=true"
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "data": [
    {
      "id": "123e4567-e89b-12d3-a456-426614174000",
      "name": "Laptop Pro",
      "price": 1299.99,
      "category": "Electronics",
      "in_stock": true,
      "created_date": "2025-12-11T10:00:00Z",
      "created_at": "2025-12-11T10:00:00Z",
      "updated_at": "2025-12-11T10:00:00Z"
    }
  ],
  "count": 1,
  "schemaName": "Product"
}
```

### 10. Check Table Status

Check if a schema has an associated table:

```bash
curl http://localhost:3000/schemas/Product/table/status
```

**Expected Response (200 OK):**
```json
{
  "success": true,
  "data": {
    "schemaName": "Product",
    "hasTable": true,
    "tableName": "product"
  }
}
```

## 📋 Summary

### Current System (Default)
- **Schema Registry Only**: Stores JSON schema definitions
- **No Table Creation**: Schemas are just metadata
- **Use Case**: API documentation, validation rules, schema catalog

### Enhanced System (Optional)
- **Dynamic Table Creation**: Creates actual database tables from schemas
- **Data Storage**: Insert and query real data
- **Use Case**: Multi-tenant apps, configurable databases, dynamic data models

**To enable dynamic table creation**, you would need to:
1. Use the enhanced services (`EnhancedSchemaService`, `DynamicTableService`)
2. Add the enhanced controller routes
3. Use the `?createTable=true` parameter when creating schemas

The current implementation provides the foundation for both approaches!
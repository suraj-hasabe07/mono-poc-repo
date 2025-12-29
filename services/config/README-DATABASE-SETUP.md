# Database Setup Instructions

## Prerequisites

1. **PostgreSQL Installation**: Make sure PostgreSQL is installed and running on your system.

2. **Database Configuration**: The application is configured to connect to PostgreSQL with these settings:
   - Host: `localhost`
   - Port: `5434`
   - Database: `dynamic_schema_management`
   - Username: `postgres`
   - Password: `pass123`

## Setup Steps

### 1. Start PostgreSQL

Make sure PostgreSQL is running on port 5434. If you're using a different port, update the `.env` file.

### 2. Create Database

Connect to PostgreSQL as a superuser and create the database:

```bash
# Connect to PostgreSQL (adjust port if needed)
psql -h localhost -p 5434 -U postgres

# Create the database
CREATE DATABASE dynamic_schema_management;

# Exit psql
\q
```

### 3. Run Database Setup

You have two options to set up the database schema:

**Option A: Using SQL script (recommended for initial setup)**
```bash
# Run the setup script
psql -h localhost -p 5434 -U postgres -d dynamic_schema_management -f setup-database.sql
```

**Option B: Using Node.js migration runner**
```bash
# Run migrations programmatically
npm run db:migrate
```

### 4. Test Connection

Test the database connection:

```bash
# Test connection with Node.js
node test-db-connection.js

# Or test with the application
npm run db:setup
```

### 5. Run Application

Start the application:

```bash
# Development mode
npm run dev

# Or build and run
npm run build
npm start
```

## Environment Variables

The application uses these environment variables (defined in `.env`):

```env
DB_HOST=localhost
DB_PORT=5434
DB_NAME=dynamic_schema_management
DB_USER=postgres
DB_PASSWORD=pass123
DB_MAX_CONNECTIONS=20
DB_CONNECTION_TIMEOUT=5000
DB_IDLE_TIMEOUT=30000
DB_RETRY_ATTEMPTS=3
DB_RETRY_DELAY_MS=1000
```

## Troubleshooting

### Connection Refused Error

If you get `ECONNREFUSED` error:

1. **Check PostgreSQL Status**:
   ```bash
   # On Windows (if using Windows services)
   sc query postgresql-x64-13
   
   # Or check if process is running
   tasklist | findstr postgres
   ```

2. **Check Port Configuration**:
   - Verify PostgreSQL is listening on port 5434
   - Check `postgresql.conf` for port settings
   - Check `pg_hba.conf` for authentication settings

3. **Check Database Exists**:
   ```bash
   psql -h localhost -p 5434 -U postgres -l
   ```

### Authentication Failed

If you get authentication errors:

1. **Check Password**: Verify the password in `.env` matches your PostgreSQL user password
2. **Check pg_hba.conf**: Ensure local connections are allowed
3. **Create User**: If needed, create the postgres user with the correct password

### Database Does Not Exist

If the database doesn't exist:

```sql
-- Connect as superuser
psql -h localhost -p 5434 -U postgres

-- Create database
CREATE DATABASE dynamic_schema_management;

-- Grant permissions if needed
GRANT ALL PRIVILEGES ON DATABASE dynamic_schema_management TO postgres;
```

## Testing

Once the database is set up, you can run the tests:

```bash
# Run all tests
npm test

# Run specific test suites
npm run test:watch
```

The tests use mocked database connections, so they don't require a real database connection.

## API Usage

Once everything is set up, you can test the API:

```bash
# Start the server
npm run dev

# Test with curl (in another terminal)
curl -X POST http://localhost:3000/schemas \
  -H "Content-Type: application/json" \
  -d '{
    "name": "TestSchema",
    "version": "1.0.0",
    "schema_definition": {
      "type": "object",
      "properties": {
        "id": {"type": "string"},
        "name": {"type": "string"}
      }
    }
  }'
```
-- Database setup script for Dynamic Data Schema Management
-- Run this script to create the database and required tables

-- Create database (run this as superuser if database doesn't exist)
-- CREATE DATABASE dynamic_schema_management;

-- Connect to the database and create tables
\c dynamic_schema_management;

-- Create the business_object_schemas table
CREATE TABLE IF NOT EXISTS business_object_schemas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  version VARCHAR(50) NOT NULL,
  schema_definition JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB,
  
  -- Add constraints
  CONSTRAINT unique_name_version UNIQUE (name, version),
  CONSTRAINT name_not_empty CHECK (length(trim(name)) > 0),
  CONSTRAINT version_not_empty CHECK (length(trim(version)) > 0)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_schemas_name ON business_object_schemas(name);
CREATE INDEX IF NOT EXISTS idx_schemas_version ON business_object_schemas(version);
CREATE INDEX IF NOT EXISTS idx_schemas_definition ON business_object_schemas USING GIN(schema_definition);
CREATE INDEX IF NOT EXISTS idx_schemas_metadata ON business_object_schemas USING GIN(metadata);
CREATE INDEX IF NOT EXISTS idx_schemas_created_at ON business_object_schemas(created_at);

-- Create a function to automatically update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_business_object_schemas_updated_at ON business_object_schemas;
CREATE TRIGGER update_business_object_schemas_updated_at
    BEFORE UPDATE ON business_object_schemas
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert some sample data for testing (optional)
INSERT INTO business_object_schemas (name, version, schema_definition, metadata) 
VALUES 
  (
    'Customer', 
    '1.0.0', 
    '{"type": "object", "properties": {"id": {"type": "string"}, "name": {"type": "string"}, "email": {"type": "string"}}}',
    '{"description": "Customer schema for CRM integration", "author": "System"}'
  ),
  (
    'Order', 
    '1.0.0', 
    '{"type": "object", "properties": {"id": {"type": "string"}, "customerId": {"type": "string"}, "items": {"type": "array"}}}',
    '{"description": "Order schema for e-commerce integration", "author": "System"}'
  )
ON CONFLICT (name, version) DO NOTHING;

-- Display table info
\d business_object_schemas;

-- Show sample data
SELECT id, name, version, created_at FROM business_object_schemas LIMIT 5;
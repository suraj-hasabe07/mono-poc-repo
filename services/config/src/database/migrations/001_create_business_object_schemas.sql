-- Migration: Create business_object_schemas table
-- Description: Creates the main table for storing business object schemas with JSONB support

-- Enable UUID extension (use gen_random_uuid() which is available in PostgreSQL 13+)
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS business_object_schemas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  version VARCHAR(50) NOT NULL,
  schema_definition JSONB NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  metadata JSONB
);

-- Create indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_schemas_name ON business_object_schemas(name);
CREATE INDEX IF NOT EXISTS idx_schemas_version ON business_object_schemas(version);
CREATE INDEX IF NOT EXISTS idx_schemas_name_version ON business_object_schemas(name, version);
CREATE INDEX IF NOT EXISTS idx_schemas_created_at ON business_object_schemas(created_at);
CREATE INDEX IF NOT EXISTS idx_schemas_updated_at ON business_object_schemas(updated_at);

-- GIN index for JSONB query performance
CREATE INDEX IF NOT EXISTS idx_schemas_definition ON business_object_schemas USING GIN(schema_definition);
CREATE INDEX IF NOT EXISTS idx_schemas_metadata ON business_object_schemas USING GIN(metadata);

-- Add unique constraint for name and version combination
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conname = 'unique_name_version' 
        AND conrelid = 'business_object_schemas'::regclass
    ) THEN
        ALTER TABLE business_object_schemas 
        ADD CONSTRAINT unique_name_version UNIQUE (name, version);
    END IF;
END $$;

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at on row updates
DROP TRIGGER IF EXISTS update_business_object_schemas_updated_at ON business_object_schemas;
CREATE TRIGGER update_business_object_schemas_updated_at
    BEFORE UPDATE ON business_object_schemas
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();
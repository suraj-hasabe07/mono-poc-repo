-- Initialize B2B2C Platform Database

-- Create databases for each service
CREATE DATABASE auth_service;
CREATE DATABASE config_service;
CREATE DATABASE instance_service;
CREATE DATABASE compliance_service;
CREATE DATABASE workflow_service;
CREATE DATABASE mfa_service;

-- Create shared schemas
CREATE SCHEMA IF NOT EXISTS shared;
CREATE SCHEMA IF NOT EXISTS audit;

-- Create shared tables
CREATE TABLE IF NOT EXISTS shared.users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    roles TEXT[] DEFAULT '{}',
    permissions TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS shared.sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES shared.users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    device_info JSONB,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit.audit_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(100) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL,
    user_id UUID REFERENCES shared.users(id),
    changes JSONB,
    metadata JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_users_email ON shared.users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON shared.sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at ON shared.sessions(expires_at);
CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit.audit_records(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit.audit_records(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_user_id ON audit.audit_records(user_id);

-- Insert default admin user
INSERT INTO shared.users (email, name, password_hash, roles, permissions) 
VALUES (
    'admin@b2b2c.com',
    'System Administrator',
    '$2b$10$rQZ8kHWKtGY5uFJ5uFJ5uOJ5uFJ5uFJ5uFJ5uFJ5uFJ5uFJ5uFJ5u', -- password: admin123
    ARRAY['admin', 'user'],
    ARRAY['*']
) ON CONFLICT (email) DO NOTHING;

-- Create functions for updated_at triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON shared.users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
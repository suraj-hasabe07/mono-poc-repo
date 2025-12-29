// Shared types for B2B2C Platform

// User and Authentication Types
export interface User {
  id: string;
  email: string;
  name: string;
  roles: string[];
  permissions: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthToken {
  token: string;
  refreshToken: string;
  expiresAt: Date;
  userId: string;
}

export interface MFAChallenge {
  challengeId: string;
  type: 'totp' | 'sms' | 'email';
  expiresAt: Date;
}

// Schema and Configuration Types
export interface Schema {
  id: string;
  name: string;
  version: string;
  definition: Record<string, any>;
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface ValidationRule {
  id: string;
  name: string;
  expression: string;
  errorMessage: string;
  severity: 'error' | 'warning' | 'info';
}

// Business Object Types
export interface BusinessObject {
  id: string;
  type: string;
  data: Record<string, any>;
  schemaId: string;
  version: number;
  createdAt: Date;
  updatedAt: Date;
}

// Audit and Compliance Types
export interface AuditRecord {
  id: string;
  entityType: string;
  entityId: string;
  action: string;
  userId: string;
  timestamp: Date;
  changes: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  exchangeRate: number;
}

export interface PricingRule {
  id: string;
  name: string;
  conditions: Record<string, any>;
  calculation: string;
  currency: string;
}

// Notification Types
export interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  userId: string;
  read: boolean;
  createdAt: Date;
}

// Workflow Types
export interface WorkflowDefinition {
  id: string;
  name: string;
  version: string;
  steps: WorkflowStep[];
  triggers: WorkflowTrigger[];
}

export interface WorkflowStep {
  id: string;
  name: string;
  type: string;
  config: Record<string, any>;
  nextSteps: string[];
}

export interface WorkflowTrigger {
  id: string;
  type: string;
  conditions: Record<string, any>;
}

// API Response Types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T = any> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Service Configuration Types
export interface ServiceConfig {
  name: string;
  version: string;
  port: number;
  database?: DatabaseConfig;
  redis?: RedisConfig;
  jwt?: JWTConfig;
}

export interface DatabaseConfig {
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
}

export interface RedisConfig {
  host: string;
  port: number;
  password?: string;
}

export interface JWTConfig {
  secret: string;
  expiresIn: string;
  refreshExpiresIn: string;
}
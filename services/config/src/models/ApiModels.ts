// API request and response models

// POST /schemas request
export interface CreateSchemaRequest {
  name: string;
  version: string;
  schema_definition: object;
  metadata?: object;
}

// API response
export interface SchemaResponse {
  id: string;
  name: string;
  version: string;
  schema_definition: object;
  created_at: string;
  updated_at: string;
  metadata?: object;
}

// Error response
export interface ErrorResponse {
  error: string;
  message: string;
  details?: any;
}
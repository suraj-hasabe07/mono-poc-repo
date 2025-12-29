// BusinessObjectSchema entity interface
export interface BusinessObjectSchema {
  id: string;                    // Unique identifier (UUID)
  name: string;                  // Human-readable schema name
  version: string;               // Schema version for compatibility
  schema_definition: object;     // Flexible JSON schema object (stored as JSONB)
  created_at: Date;             // Creation timestamp
  updated_at: Date;             // Last modification timestamp
  metadata?: {                  // Optional metadata
    description?: string;
    tags?: string[];
    author?: string;
  };
}
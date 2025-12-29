# Design Document: POC-6 Compliance, Multi-Currencies, and Notifications

## Overview

POC-6 is a proof-of-concept implementation that validates three critical system capabilities: compliance through comprehensive audit logging, financial accuracy through multi-currency pricing calculations, and stakeholder engagement through event notifications. The design integrates an AuditRecord model that captures all business object modifications, a pricing calculation engine that applies rules and exchange rates, and a notification system that alerts stakeholders of significant events.

The system architecture separates concerns into distinct layers: data models, business logic for pricing and auditing, persistence mechanisms, and presentation components. This separation enables independent testing and evolution of each component.

### Technology Stack

- **Language**: TypeScript
- **Backend Framework**: Node.js with Express.js
- **Frontend Framework**: React with TypeScript
- **Testing Framework**: Jest (unit tests)
- **Property-Based Testing**: fast-check
- **Database**: PostgreSQL (containerized with Docker)
- **API**: RESTful API with JSON
- **Build Tool**: TypeScript compiler (tsc)
- **Package Manager**: npm
- **Containerization**: Docker and Docker Compose

### Database Configuration

For POC-6, we use PostgreSQL running in a Docker container:

- **Database Host**: localhost
- **Database Port**: 5432 (standard PostgreSQL port)
- **Alternative Port**: 55432 (if port 5432 is already in use)
- **Connection String Format**: `postgresql://username:password@localhost:5432/poc6_db`
- **Docker Compose**: Includes PostgreSQL service with volume persistence

**Note**: If port 5432 is unavailable, the connection string should use port 55432: `postgresql://username:password@localhost:55432/poc6_db`

The Docker setup includes:
- PostgreSQL container with initialization scripts
- Volume for data persistence
- Environment variables for credentials
- Network configuration for backend-database communication

## Architecture

The system follows a layered architecture with clear separation of concerns:

```
┌─────────────────────────────────────────────────────────┐
│                  Presentation Layer                      │
│         (Frontend Components, API Responses)             │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│                   Business Logic Layer                   │
│    (Pricing Calculation, Audit Creation, Notifications) │
└─────────────────────────────────────────────────────────┘
                          ↓
┌─────────────────────────────────────────────────────────┐
│                   Persistence Layer                      │
│         (Audit Log Storage, Business Object DB)         │
└─────────────────────────────────────────────────────────┘
```

### Key Design Decisions

1. **Audit-First Approach**: AuditRecords are created and persisted before the main transaction completes, ensuring no modifications go untracked.
2. **Pricing as a Pure Function**: The pricing calculation is implemented as a stateless function that takes input parameters and returns calculated prices, enabling easy testing and composition.
3. **Notification Decoupling**: Notifications are generated as side effects of audit events but do not block transaction completion.
4. **Currency Precision**: All currency calculations maintain two decimal places to prevent floating-point precision errors.

## Components and Interfaces

### 1. AuditRecord Model

```typescript
interface AuditRecord {
  id: string;                    // Unique identifier
  timestamp: ISO8601DateTime;    // When the change occurred
  user_id: string;               // Who made the change
  action_type: 'CREATE' | 'UPDATE' | 'DELETE';
  object_id: string;             // ID of the modified object
  object_type: string;           // Type of object (e.g., 'BusinessObject')
  changes_before: Record<string, any>;  // State before modification
  changes_after: Record<string, any>;   // State after modification
}
```

### 2. BusinessObject Schema

```typescript
interface BusinessObject {
  id: string;
  name: string;
  base_price: number;            // Price in base currency
  base_currency: string;         // ISO 4217 currency code (e.g., 'USD')
  pricing_rules: PricingRule[];   // Array of pricing transformations
  created_at: ISO8601DateTime;
  updated_at: ISO8601DateTime;
}

interface PricingRule {
  type: 'markup' | 'discount';
  value: number;                 // Percentage for markup, absolute for discount
  description: string;
}
```

### 3. Pricing Calculation Engine

```typescript
interface PricingCalculationInput {
  base_price: number;
  base_currency: string;
  target_currency: string;
  pricing_rules: PricingRule[];
  exchange_rates: Record<string, number>;  // e.g., { 'USD_EUR': 0.92 }
}

interface PricingCalculationOutput {
  base_price: number;
  base_currency: string;
  price_after_rules: number;
  exchange_rate: number;
  final_price: number;
  target_currency: string;
}

function calculatePrice(input: PricingCalculationInput): PricingCalculationOutput
```

### 4. Audit Log Service

```typescript
interface AuditLogService {
  createAuditRecord(record: AuditRecord): Promise<void>;
  queryAuditLog(filters: AuditQueryFilters): Promise<AuditRecord[]>;
  getAuditTrail(objectId: string): Promise<AuditRecord[]>;
}

interface AuditQueryFilters {
  object_id?: string;
  action_type?: string;
  start_date?: ISO8601DateTime;
  end_date?: ISO8601DateTime;
}
```

### 5. Instance Update Handler

```typescript
interface InstanceUpdateRequest {
  id: string;
  updates: Partial<BusinessObject>;
  user_id: string;
}

async function updateInstance(request: InstanceUpdateRequest): Promise<BusinessObject>
```

The handler performs these steps:
1. Retrieve current instance state
2. Validate updates
3. Create AuditRecord with before/after states
4. Persist AuditRecord to Audit Log
5. Apply updates to instance
6. Persist updated instance
7. Generate notification
8. Return updated instance

### 6. Notification Service

```typescript
interface Notification {
  id: string;
  timestamp: ISO8601DateTime;
  event_type: string;
  recipient_id: string;
  subject: string;
  body: string;
  audit_record_id: string;
  is_read: boolean;
}

interface NotificationService {
  sendNotification(notification: Notification): Promise<void>;
  getNotifications(userId: string): Promise<Notification[]>;
  markAsRead(notificationId: string): Promise<void>;
}
```

**Notification Delivery Mechanism**: 

For POC-6, the notification system operates as follows:

1. **In-App Notifications**: Notifications are persisted in the notification storage and can be retrieved via the `getNotifications()` API endpoint. Frontend components can poll this endpoint or use WebSocket connections to display notifications in real-time on the webpage.

2. **Notification Display**: The frontend displays notifications in a notification center or toast/banner component on the webpage, showing:
   - The action that triggered the notification (CREATE, UPDATE, DELETE)
   - The object that was modified
   - A summary of what changed
   - Timestamp of the event

3. **Notification Persistence**: All notifications are stored in the database for audit purposes and can be retrieved by users at any time.

4. **Read Status**: Notifications track whether they have been read by the user, allowing the frontend to distinguish between new and previously viewed notifications.

For this POC, we focus on the in-app notification mechanism. Future enhancements could include email notifications, SMS alerts, or push notifications.

### 7. Frontend Price Display Component

```typescript
interface PriceDisplayProps {
  businessObject: BusinessObject;
  target_currency: string;
  exchange_rates: Record<string, number>;
}

component PriceDisplay(props: PriceDisplayProps) {
  // Displays:
  // - Base price with base currency
  // - Pricing rules applied
  // - Exchange rate used
  // - Final price with target currency
}
```

## Data Models

### AuditRecord Storage Schema

```json
{
  "id": "audit_001",
  "timestamp": "2024-01-15T10:30:00Z",
  "user_id": "user_123",
  "action_type": "UPDATE",
  "object_id": "obj_456",
  "object_type": "BusinessObject",
  "changes_before": {
    "base_price": 100.00,
    "base_currency": "USD"
  },
  "changes_after": {
    "base_price": 120.00,
    "base_currency": "USD"
  }
}
```

### BusinessObject Storage Schema

```json
{
  "id": "obj_456",
  "name": "Premium Service",
  "base_price": 120.00,
  "base_currency": "USD",
  "pricing_rules": [
    {
      "type": "markup",
      "value": 20,
      "description": "Premium tier markup"
    }
  ],
  "created_at": "2024-01-10T08:00:00Z",
  "updated_at": "2024-01-15T10:30:00Z"
}
```

### Notification Storage Schema

```json
{
  "id": "notif_789",
  "timestamp": "2024-01-15T10:30:00Z",
  "event_type": "OBJECT_UPDATED",
  "recipient_id": "user_123",
  "subject": "Business Object Updated",
  "body": "Premium Service was updated. Base price changed from $100.00 to $120.00",
  "audit_record_id": "audit_001"
}
```

## Error Handling

1. **Invalid Currency Codes**: If base_currency or target_currency is not a valid ISO 4217 code, the system SHALL reject the operation with a 400 Bad Request error.

2. **Missing Exchange Rates**: If an exchange rate for the required currency pair is not available, the system SHALL return a 503 Service Unavailable error.

3. **Audit Log Persistence Failure**: If the AuditRecord cannot be persisted, the system SHALL rollback the entire transaction and return a 500 Internal Server Error.

4. **Invalid Pricing Rules**: If pricing_rules contain invalid data (negative percentages, non-numeric values), the system SHALL reject the operation with a 400 Bad Request error.

5. **Concurrent Modifications**: If an instance is modified concurrently, the system SHALL use optimistic locking and return a 409 Conflict error, requiring the client to retry.

6. **Notification Delivery Failure**: If a notification cannot be delivered, the system SHALL log the failure but not block the transaction completion.

## Testing Strategy

### Unit Testing Approach

Unit tests verify specific examples and edge cases:

- **Pricing Calculation Tests**: Test individual pricing rules (markup, discount), exchange rate application, and decimal precision
- **AuditRecord Creation Tests**: Verify correct capture of before/after states, timestamp generation, and field validation
- **Instance Update Tests**: Test successful updates, validation failures, and concurrent modification handling
- **Notification Generation Tests**: Verify correct notification content and recipient identification

### Property-Based Testing Approach

Property-based tests verify universal properties that should hold across all inputs using **fast-check** (a JavaScript/TypeScript PBT library):

- Each property test runs a minimum of 100 iterations with randomly generated inputs
- Tests are tagged with comments referencing the specific correctness property
- Properties validate invariants, round-trip operations, and metamorphic relationships

**Property-Based Testing Library**: fast-check (npm package)

**Configuration**: Minimum 100 iterations per property test

**Test Tagging Format**: Each property test includes a comment with the format:
```
/**
 * Feature: poc-6-compliance-multicurrency-notifications, Property X: [Property Description]
 * Validates: Requirements [requirement numbers]
 */
```

### Test Coverage Strategy

- **Core Logic**: All pricing calculations, audit record creation, and notification generation are covered by property-based tests
- **Edge Cases**: Empty pricing rules, zero prices, extreme exchange rates are tested as edge cases within property generators
- **Integration Points**: Instance update flow is tested end-to-end with both unit and property-based tests
- **Error Conditions**: Invalid inputs, missing data, and failure scenarios are tested with both approaches


## Correctness Properties

A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.

### Property 1: Create Action Generates Audit Record

*For any* BusinessObject creation, the system should generate an AuditRecord with action_type "CREATE" and persist it to the Audit Log.

**Validates: Requirements 1.1**

### Property 2: Update Action Captures Before and After States

*For any* BusinessObject update, the system should create an AuditRecord with action_type "UPDATE" that contains both the before and after states of the modified fields.

**Validates: Requirements 1.2, 5.2**

### Property 3: AuditRecord Contains All Required Fields

*For any* AuditRecord, it should contain all required fields (id, timestamp, user_id, action_type, object_id, object_type, changes_before, changes_after) with appropriate data types.

**Validates: Requirements 1.3, 2.1, 2.2**

### Property 4: Audit Log Returns Records in Chronological Order

*For any* query of the Audit Log, all returned AuditRecords should be ordered by timestamp in ascending order.

**Validates: Requirements 1.5**

### Property 5: AuditRecord Serialization Round Trip

*For any* AuditRecord, serializing it to JSON and then deserializing should produce an equivalent record with all fields preserved, including complex objects in changes_before and changes_after.

**Validates: Requirements 2.3, 2.4**

### Property 6: Currency Conversion Applies Correct Exchange Rate

*For any* pricing calculation with base_currency and target_currency, the system should apply the correct exchange rate for that currency pair to convert the base price.

**Validates: Requirements 3.1, 3.4**

### Property 7: Pricing Rules Applied Before Currency Conversion

*For any* pricing calculation, all pricing_rules should be applied to the base price before currency conversion occurs, resulting in a price_after_rules that is then converted.

**Validates: Requirements 3.2, 8.1, 8.2, 8.3, 8.4**

### Property 8: Pricing Calculation Returns Target Currency

*For any* pricing calculation, the output should include the target_currency identifier alongside the final_price.

**Validates: Requirements 3.3**

### Property 9: Currency Values Maintain Two Decimal Precision

*For any* price calculation, the final_price should be formatted to exactly two decimal places without rounding errors.

**Validates: Requirements 3.5**

### Property 10: BusinessObject Schema Includes Currency and Pricing Fields

*For any* BusinessObject, it should contain both base_currency and pricing_rules fields with appropriate structure and data types.

**Validates: Requirements 4.1, 4.2, 4.5**

### Property 11: Base Currency Validation

*For any* BusinessObject creation or update, if base_currency is provided, it should be a valid ISO 4217 currency code; invalid codes should be rejected.

**Validates: Requirements 4.3**

### Property 12: Pricing Rules Preservation Round Trip

*For any* BusinessObject with pricing_rules, serializing and deserializing should preserve the complete pricing_rules configuration as a structured object.

**Validates: Requirements 4.4**

### Property 13: Instance Update Captures Before State

*For any* PUT request to /instance/{id}, the system should capture the current state of the instance before applying modifications.

**Validates: Requirements 5.1**

### Property 14: Failed Update Does Not Create Audit Record

*For any* failed instance update (due to validation errors or conflicts), no AuditRecord should be created and the instance state should remain unchanged.

**Validates: Requirements 5.4**

### Property 15: Successful Update Returns Modified Instance

*For any* successful instance update, the returned instance should contain all applied modifications.

**Validates: Requirements 5.5**

### Property 16: Frontend Displays Final Price in Target Currency

*For any* frontend price display component, the rendered output should show the final calculated price in the target currency.

**Validates: Requirements 6.1, 6.2**

### Property 17: Frontend Displays Conversion Details

*For any* frontend price display component with currency conversion, the rendered output should include base price, exchange rate used, and final price.

**Validates: Requirements 6.3**

### Property 18: Frontend Recalculates on Currency Change

*For any* frontend component where the user changes their preferred currency, the displayed price should be recalculated and updated to reflect the new currency.

**Validates: Requirements 6.4**

### Property 19: Price Formatting Follows Currency Conventions

*For any* price display, the formatting (decimal separator, thousands separator, currency symbol placement) should follow the conventions of the target currency.

**Validates: Requirements 6.5**

### Property 20: Notification Generated for Audit Events

*For any* AuditRecord created for a significant change, a corresponding Notification should be generated and sent to relevant stakeholders.

**Validates: Requirements 7.1**

### Property 21: Notification Contains Required Fields

*For any* Notification, it should contain action_type, object_identifier, timestamp, and a summary of changes.

**Validates: Requirements 7.2**

### Property 22: Multiple Changes Generate Multiple Notifications

*For any* sequence of multiple instance updates, each update should generate an individual Notification.

**Validates: Requirements 7.4**

### Property 23: Notifications Are Persisted

*For any* generated Notification, it should be persisted and retrievable from the notification storage system.

**Validates: Requirements 7.5**

### Property 24: Pricing Rules Applied Sequentially

*For any* set of pricing_rules, they should be applied in a consistent, sequential order to the base price, with each rule operating on the result of the previous rule.

**Validates: Requirements 8.1, 8.4**

### Property 25: Markup Rule Increases Price Correctly

*For any* pricing rule with type "markup" and a percentage value, the base price should be increased by that percentage.

**Validates: Requirements 8.2**

### Property 26: Discount Rule Decreases Price Correctly

*For any* pricing rule with type "discount" and an amount value, the base price should be decreased by that amount.

**Validates: Requirements 8.3**

### Property 27: Calculation Trail Preserved

*For any* pricing calculation with multiple rules applied, the system should preserve the calculation trail showing the base price, each intermediate result after rule application, and the final price.

**Validates: Requirements 8.5**

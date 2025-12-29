# Implementation Plan

- [x] 1. Create and finalize OpenAPI specification




  - Update auth-spec.yaml with complete User model schema and CRUD endpoints
  - Define request/response schemas, validation rules, and security requirements
  - Specify error response schemas and HTTP status codes
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [x] 2. Set up project structure and core interfaces






  - Create directory structure for User CRUD components within existing Auth Service
  - Define TypeScript interfaces for User model, requests, and responses
  - Set up testing framework with fast-check for property-based testing
  - _Requirements: 9.1_

- [x] 3. Implement User data model and validation





- [x] 3.1 Create User entity model with TypeScript interfaces

  - Define User class with id, username, role, client_id, status fields
  - Implement UserRole and UserStatus enums
  - Create validation interfaces and types
  - _Requirements: 2.1, 2.2_

- [x] 3.2 Write property test for user creation


  - **Property 1: User creation generates required fields**
  - **Validates: Requirements 2.1, 2.2**

- [x] 3.3 Implement user data validation logic


  - Create validation functions for username, role, status
  - Implement business rules for client_id assignment
  - Add duplicate username checking
  - _Requirements: 6.1, 6.2, 6.3_

- [x] 3.4 Write property test for validation logic


  - **Property 11: Invalid user data is rejected**
  - **Property 12: Missing required fields are rejected**
  - **Property 13: Duplicate usernames are rejected**
  - **Validates: Requirements 6.1, 6.2, 6.3**

- [x] 4. Create in-memory database and repository







- [x] 4.1 Implement in-memory user database


  - Create InMemoryUserDatabase class with Map-based storage
  - Implement username indexing for uniqueness checks
  - Add data consistency and integrity checks
  - _Requirements: 2.1, 2.3, 2.4, 2.5, 2.6_

- [x] 4.2 Implement User repository with CRUD operations


  - Create UserRepository interface and implementation
  - Implement save, findById, findAll, update, delete methods
  - Add pagination support for user listing
  - _Requirements: 2.3, 2.4, 2.5, 2.6_

- [x] 4.3 Write property tests for repository operations



  - **Property 5: Non-existent user operations return 404**
  - **Property 6: User listing includes pagination**
  - **Property 8: User deletion removes records**
  - **Validates: Requirements 2.3, 2.4, 2.6**

- [x] 5. Implement business logic layer





- [x] 5.1 Create User service with business logic


  - Implement UserService interface with CRUD methods
  - Add client_id assignment logic based on role
  - Implement user data transformation and sanitization
  - _Requirements: 2.1, 2.2, 2.5_

- [x] 5.2 Write property test for user updates


  - **Property 7: User updates preserve immutable fields**
  - **Validates: Requirements 2.5**

- [x] 5.3 Implement error handling and response formatting


  - Create standardized error response format
  - Implement HTTP status code mapping
  - Add validation error aggregation
  - _Requirements: 7.1, 7.2, 7.3_

- [x] 5.4 Write property tests for response formatting


  - **Property 15: Successful operations return correct status codes**
  - **Property 16: Error responses follow consistent format**
  - **Property 17: Data responses match OpenAPI schema**
  - **Validates: Requirements 7.1, 7.2, 7.3**

- [x] 6. Implement authentication and authorization





- [x] 6.1 Create JWT authentication middleware


  - Implement token validation and signature verification
  - Add token expiration checking
  - Extract and validate user roles from token payload
  - _Requirements: 3.4, 3.5_

- [x] 6.2 Write property tests for JWT validation


  - **Property 4: JWT token validation is enforced**
  - **Property 10: Invalid tokens are rejected**
  - **Validates: Requirements 3.4, 3.5**

- [x] 6.3 Implement role-based access control


  - Create ADMIN-only access enforcement
  - Add 401/403 error handling for unauthorized access
  - Implement security middleware for all user endpoints
  - _Requirements: 3.1, 3.2, 3.3_

- [x] 6.4 Write property tests for access control


  - **Property 2: ADMIN users have full access**
  - **Property 3: Non-ADMIN users are denied access**
  - **Property 9: Unauthenticated requests are rejected**
  - **Validates: Requirements 3.1, 3.2, 3.3**

- [x] 7. Create User CRUD controllers





- [x] 7.1 Implement POST /users endpoint


  - Create user creation controller with validation
  - Integrate with authentication middleware
  - Return 201 with created user data
  - _Requirements: 2.1, 8.1_

- [x] 7.2 Implement GET /users and GET /users/{id} endpoints

  - Create user retrieval controllers with pagination
  - Add individual user lookup by ID
  - Handle 404 for non-existent users
  - _Requirements: 2.3, 2.4, 8.2, 8.3_

- [x] 7.3 Implement PUT /users/{id} endpoint

  - Create user update controller with validation
  - Prevent modification of immutable fields (id, client_id)
  - Return updated user data
  - _Requirements: 2.5, 8.4_

- [x] 7.4 Implement DELETE /users/{id} endpoint

  - Create user deletion controller
  - Return 204 on successful deletion
  - Handle 404 for non-existent users
  - _Requirements: 2.6, 8.5_

- [x] 7.5 Write property test for JSON handling


  - **Property 14: Malformed JSON is rejected**
  - **Property 18: Content type support is consistent**
  - **Validates: Requirements 6.5, 7.5**

- [x] 8. Integrate with existing Auth Service





- [x] 8.1 Add user routes to existing router


  - Integrate /users endpoints into Auth Service routing
  - Ensure consistent URL patterns and middleware usage
  - Maintain existing API conventions
  - _Requirements: 9.1_

- [x] 8.2 Configure middleware chain for user endpoints


  - Apply JWT authentication middleware to all user routes
  - Add ADMIN-only authorization middleware
  - Integrate with existing error handling
  - _Requirements: 9.3, 9.4, 9.5_

- [x] 9. Generate test JWT tokens





- [x] 9.1 Create test token generation utility


  - Generate valid JWT tokens for ADMIN, MANAGER, EMPLOYEE roles
  - Include proper claims, signatures, and expiration times
  - Create tokens for testing various scenarios
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 9.2 Create token validation test scenarios


  - Test ADMIN token access to all operations
  - Test MANAGER/EMPLOYEE token access denial
  - Test invalid and expired token handling
  - _Requirements: 5.5, 5.6, 5.7, 5.8_

- [x] 10. Set up contract testing




- [x] 10.1 Configure Dredd for contract testing


  - Install and configure Dredd with auth-spec.yaml
  - Create Dredd hooks for authentication and test data setup
  - Configure test reporting and output
  - _Requirements: 4.1, 4.2_

- [x] 10.2 Implement contract test scenarios


  - Create positive test scenarios (P-1 through P-5)
  - Implement negative validation scenarios (N-1 through N-3)
  - Add security and access control scenarios (S-1 through S-5)
  - _Requirements: 4.4, 4.5, 4.6, 8.1-8.13_

- [x] 10.3 Write unit tests for edge cases


  - Create unit tests for controller error handling
  - Test service layer business logic edge cases
  - Add repository layer data consistency tests
  - _Requirements: 4.4, 4.5, 4.6_

- [x] 11. Checkpoint - Ensure all tests pass





  - Ensure all tests pass, ask the user if questions arise.

- [x] 12. Validate all test scenarios








- [x] 12.1 Execute positive scenario tests


  - Validate P-1: POST /users (ADMIN) → 201
  - Validate P-2: GET /users/{id} (ADMIN) → 200
  - Validate P-3: GET /users (ADMIN) → 200
  - Validate P-4: PUT /users/{id} (ADMIN) → 200
  - Validate P-5: DELETE /users/{id} (ADMIN) → 204 + GET returns 404
  - _Requirements: 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 12.2 Execute negative validation scenario tests


  - Validate N-1: POST missing username → 400
  - Validate N-2: POST invalid role ("CEO") → 400
  - Validate N-3: PUT attempt to modify ID → 400
  - _Requirements: 8.6, 8.7, 8.8_

- [x] 12.3 Execute security and access control scenario tests


  - Validate S-1: GET /users (MANAGER) → 403
  - Validate S-2: POST /users (EMPLOYEE) → 403
  - Validate S-3: PUT /users/{id} non-existent → 404
  - Validate S-4: GET /users without token → 401
  - Validate S-5: PUT /users/{id} (MANAGER) → 403
  - _Requirements: 8.9, 8.10, 8.11, 8.12, 8.13_

- [x] 13. Final validation and documentation





- [x] 13.1 Run complete contract testing suite


  - Execute all Dredd contract tests against auth-spec.yaml
  - Validate 100% specification compliance
  - Generate comprehensive test reports
  - _Requirements: 4.7_

- [x] 13.2 Verify SPEC-D1 compliance


  - Confirm all implementation follows auth-spec.yaml exactly
  - Validate no deviations from OpenAPI specification
  - Document compliance verification results
  - _Requirements: 9.7_

- [x] 14. Final Checkpoint - Make sure all tests are passing





  - Ensure all tests pass, ask the user if questions arise.
# Implementation Plan

- [x] 1. Set up project structure and dependencies





  - Create backend directory with Express server setup
  - Create frontend directory with React app
  - Install backend dependencies: express, pg, bcrypt, speakeasy, cookie-parser, cors, uuid
  - Install frontend dependencies: react, react-router-dom, axios
  - Create Docker Compose file for PostgreSQL database
  - Set up PostgreSQL database connection configuration
  - Create environment configuration files (.env)
  - _Requirements: All_

- [x] 2. Implement database schema and models




  - [x] 2.1 Create PostgreSQL database schema

    - Write SQL migration for users table (id, username, email, password_hash, mfa_secret, timestamps)
    - Write SQL migration for sessions table (session_id, user_id, device_id, token, timestamps, is_active)
    - Create database indexes for performance
    - _Requirements: 1.1, 4.1, 4.5_
  

  - [x] 2.2 Create database connection module




    - Implement PostgreSQL connection pool
    - Create query helper functions
    - Add error handling for database operations
    - _Requirements: All_

- [x] 3. Implement User Service




  - [x] 3.1 Create User model and repository


    - Implement user data access functions (create, findById, findByUsername, findByEmail)
    - Add password hashing with bcrypt
    - Implement user existence check
    - _Requirements: 1.1, 1.2, 2.1_
  
  - [x] 3.2 Write property test for user registration




    - **Property 1: Successful registration creates account with MFA**
    - **Validates: Requirements 1.1, 1.4**
  

  - [x] 3.3 Write property test for duplicate registration





    - **Property 2: Duplicate registration rejection**
    - **Validates: Requirements 1.2**

  
  - [x] 3.4 Write property test for invalid registration data





    - **Property 3: Invalid registration data rejection**
    - **Validates: Requirements 1.3**

- [x] 4. Implement MFA Service





  - [x] 4.1 Create MFA service with speakeasy


    - Implement MFA secret generation
    - Implement TOTP code verification with time window tolerance
    - Create QR code generation for mobile app setup
    - Store MFA secret securely in database
    - _Requirements: 1.4, 3.1, 3.2_
  
  - [x] 4.2 Write property test for valid MFA code acceptance



    - **Property 6: Valid MFA code acceptance**
    - **Validates: Requirements 3.1**
  
  - [x] 4.3 Write property test for invalid MFA code rejection

    - **Property 7: Invalid MFA code rejection**
    - **Validates: Requirements 3.2**

- [x] 5. Implement Session Management Service





  - [x] 5.1 Create session service with in-memory storage


    - Implement session creation with unique IDs (UUID)
    - Implement session validation
    - Implement session storage in Map structure
    - Add session expiration logic (24 hours)
    - Implement get active sessions for user
    - _Requirements: 3.3, 4.1, 4.2, 4.3, 4.4, 4.5_
  
  - [x] 5.2 Implement session termination functions

    - Implement single session termination
    - Implement global logout (terminate all user sessions)
    - _Requirements: 5.1, 5.2, 5.3_
  
  - [x] 5.3 Write property test for session uniqueness


    - **Property 9: Session identifier uniqueness**
    - **Validates: Requirements 4.1**
  
  - [x] 5.4 Write property test for session independence


    - **Property 10: Session independence**
    - **Validates: Requirements 4.2**
  

  - [x] 5.5 Write property test for valid session access

    - **Property 11: Valid session grants access**
    - **Validates: Requirements 4.3**
  
  - [x] 5.6 Write property test for session metadata


    - **Property 12: Session metadata completeness**
    - **Validates: Requirements 4.5**

- [x] 6. Implement Authentication Service





  - [x] 6.1 Create authentication orchestration service


    - Implement login initiation (credential validation)
    - Implement login completion (MFA verification + session creation)
    - Coordinate between User, MFA, and Session services
    - _Requirements: 2.1, 2.2, 3.1, 3.2, 3.3_
  
  - [x] 6.2 Write property test for valid credentials






    - **Property 4: Valid credentials verification**
    - **Validates: Requirements 2.1**
  

  - [x] 6.3 Write property test for invalid credentials

    - **Property 5: Invalid credentials rejection**
    - **Validates: Requirements 2.2**
  
  - [x] 6.4 Write property test for MFA success creates session


    - **Property 8: MFA success creates session**
    - **Validates: Requirements 3.3**


- [x] 7. Implement API routes and controllers




  - [x] 7.1 Create authentication routes


    - POST /api/auth/register - Registration endpoint
    - POST /api/auth/login - Login initiation endpoint
    - POST /api/auth/verify-mfa - MFA verification endpoint
    - POST /api/auth/logout - Single session logout
    - POST /api/auth/logout-all - Global logout endpoint
    - GET /api/auth/session - Session validation endpoint
    - _Requirements: 1.1, 2.1, 3.1, 5.1_
  


  - [x] 7.2 Create authentication middleware

    - Implement session validation middleware
    - Extract and validate session token from cookies
    - Attach user info to request object
    - _Requirements: 4.3, 6.1, 6.2_

  
  - [x] 7.3 Create user profile route

    - GET /api/user/profile - Get authenticated user profile
    - Apply authentication middleware
    - _Requirements: 6.1_

- [x] 8. Implement error handling and validation






  - [x] 8.1 Create validation middleware


    - Implement input validation for registration (email format, password strength, username format)
    - Implement input validation for login (non-empty fields)
    - Implement input validation for MFA code (6 digits)
    - _Requirements: 1.3, 2.4, 7.4_
  
  - [x] 8.2 Create error handling middleware


    - Implement global error handler
    - Create error response formatter
    - Implement error logging
    - Ensure no sensitive data in error messages
    - _Requirements: 7.1, 7.3, 7.5_
  
  - [x] 8.3 Write property test for error message display


    - **Property 18: Error operations display messages**
    - **Validates: Requirements 7.1**
  
  - [x] 8.4 Write property test for sensitive information exclusion



    - **Property 19: Sensitive information exclusion from errors**
    - **Validates: Requirements 7.5**

- [ ] 9. Checkpoint - Ensure backend tests pass







  - Run all backend tests
  - Ensure all tests pass, ask the user if questions arise

- [x] 10. Implement React frontend structure





  - [x] 10.1 Set up React Router and app structure


    - Configure React Router with routes (/login, /verify-mfa, /welcome)
    - Create App component with routing
    - Set up axios for API calls
    - Configure API base URL
    - _Requirements: All frontend_
  
  - [x] 10.2 Create authentication context


    - Implement React Context for auth state
    - Create auth provider component
    - Implement session management in frontend
    - _Requirements: 4.3, 6.1_

- [x] 11. Implement Login UI component





  - [x] 11.1 Create Login page component


    - Create form with username/email and password inputs
    - Implement form validation (empty field checks)
    - Implement submit handler calling /api/auth/login
    - Display error messages from API
    - Navigate to MFA verification on success
    - _Requirements: 2.1, 2.2, 2.4, 2.5_
  
  - [x] 11.2 Write unit tests for Login component


    - Test form validation
    - Test error message display
    - Test navigation on success
    - _Requirements: 2.1, 2.2, 2.4_

- [x] 12. Implement MFA Verification UI component








  - [x] 12.1 Create MFA verification page component

    - Create form with MFA code input (6 digits)
    - Implement submit handler calling /api/auth/verify-mfa
    - Display error messages for invalid codes
    - Navigate to welcome page on success
    - Store session token in cookies/state
    - _Requirements: 3.1, 3.2, 3.5_
  

  - [x] 12.2 Write unit tests for MFA component






    - Test code input validation
    - Test error handling
    - Test navigation on success
    - _Requirements: 3.1, 3.2_

- [-] 13. Implement Welcome Page component


  - [x] 13.1 Create Welcome page component


    - Fetch user profile from /api/user/profile
    - Display personalized welcome message with username
    - Display current session information
    - Implement "Logout All Devices" button
    - Handle logout button click calling /api/auth/logout-all
    - Redirect to login if not authenticated
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5_
  
  - [x] 13.2 Write property test for welcome page access control


    - **Property 15: Valid session grants welcome page access**
    - **Property 16: Invalid session denies welcome page access**
    - **Validates: Requirements 6.1, 6.2**
  
  - [ ] 13.3 Write property test for welcome page rendering






    - **Property 17: Welcome page displays user information**
    - **Validates: Requirements 6.3, 6.4**

- [-] 14. Implement global logout functionality


  - [x] 14.1 Wire up global logout in frontend


    - Implement logout-all API call from Welcome page
    - Clear local session state
    - Redirect to login page after logout
    - _Requirements: 5.1, 5.2, 5.3_
  
  - [ ] 14.2 Write property test for global logout


    - **Property 13: Global logout terminates all sessions**
    - **Validates: Requirements 5.1, 5.2**
  
  - [ ] 14.3 Write property test for invalidated session rejection
    - **Property 14: Invalidated session rejection**
    - **Validates: Requirements 5.3**

- [x] 15. Implement protected route wrapper







  - [x] 15.1 Create ProtectedRoute component


    - Check for valid session before rendering
    - Redirect to login if no valid session
    - Apply to Welcome page route
    - _Requirements: 6.2_

- [ ] 16. Add styling and polish







  - [ ] 16.1 Add basic CSS styling







    - Style login form
    - Style MFA verification form
    - Style welcome page
    - Ensure responsive design
    - _Requirements: UI requirements_

- [ ] 17. Final checkpoint - Ensure all tests pass





  - Run all backend and frontend tests
  - Test end-to-end flows manually
  - Ensure all tests pass, ask the user if questions arise

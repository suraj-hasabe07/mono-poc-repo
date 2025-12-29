import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import * as fc from 'fast-check';
import Welcome from './Welcome';
import apiClient from '../api/client';
import { AuthProvider } from '../context/AuthContext';

// Mock the API client
vi.mock('../api/client');

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('Welcome Component - Property-Based Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const renderWelcome = () => {
    return render(
      <BrowserRouter>
        <AuthProvider>
          <Welcome />
        </AuthProvider>
      </BrowserRouter>
    );
  };

  /**
   * Feature: auth-system, Property 15: Valid session grants welcome page access
   * Validates: Requirements 6.1
   * 
   * For any user with a valid session, accessing the welcome page should display the page content.
   */
  it('Property 15: Valid session grants welcome page access', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          userId: fc.uuid(),
          username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
          email: fc.emailAddress(),
          sessionId: fc.uuid(),
          deviceId: fc.string({ minLength: 5, maxLength: 50 }),
        }),
        async (userData) => {
          vi.clearAllMocks();

          // Mock valid session check - this will be called by AuthContext on mount
          vi.mocked(apiClient.get).mockImplementation((url: string) => {
            if (url === '/auth/session') {
              return Promise.resolve({
                data: {
                  success: true,
                  session: {
                    sessionId: userData.sessionId,
                    userId: userData.userId,
                    deviceId: userData.deviceId,
                  },
                  user: {
                    id: userData.userId,
                    username: userData.username,
                    email: userData.email,
                  },
                },
              });
            }
            if (url === '/user/profile') {
              return Promise.resolve({
                data: {
                  success: true,
                  data: {
                    user: {
                      id: userData.userId,
                      username: userData.username,
                      email: userData.email,
                    },
                    currentSession: {
                      sessionId: userData.sessionId,
                      deviceId: userData.deviceId,
                      createdAt: new Date().toISOString(),
                      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                    },
                    activeSessions: [],
                  },
                },
              });
            }
            return Promise.reject(new Error('Unknown endpoint'));
          });

          const { unmount } = renderWelcome();

          // Wait for profile to load
          await waitFor(() => {
            const welcomeText = screen.queryByText(new RegExp(`Welcome, ${userData.username}!`, 'i'));
            return welcomeText !== null;
          }, { timeout: 10000 });

          // Verify page content is displayed
          expect(screen.getByText(/Your Profile/i)).toBeInTheDocument();
          expect(screen.getByText(userData.username)).toBeInTheDocument();
          expect(screen.getByText(userData.email)).toBeInTheDocument();

          unmount();
        }
      ),
      { numRuns: 10 }
    );
  }, 30000);

  /**
   * Feature: auth-system, Property 16: Invalid session denies welcome page access
   * Validates: Requirements 6.2
   * 
   * For any request to access the welcome page without a valid session, 
   * the system should deny access and redirect to login.
   */
  it('Property 16: Invalid session denies welcome page access', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.constantFrom(
          // No session token
          { scenario: 'no-session', error: { response: { status: 401 } } },
          // Expired session
          { scenario: 'expired', error: { response: { status: 401, data: { error: { code: 'INVALID_SESSION' } } } } },
          // Invalid session token
          { scenario: 'invalid', error: { response: { status: 401, data: { error: { code: 'INVALID_SESSION' } } } } }
        ),
        async (testCase) => {
          vi.clearAllMocks();

          // Mock invalid session - both session check and profile fetch should fail
          vi.mocked(apiClient.get).mockRejectedValue(testCase.error);

          const { unmount } = renderWelcome();

          // Should redirect to login
          await waitFor(() => {
            expect(mockNavigate).toHaveBeenCalledWith('/login');
          }, { timeout: 3000 });

          // Should not display welcome content
          expect(screen.queryByText(/Welcome,/i)).not.toBeInTheDocument();

          unmount();
        }
      ),
      { numRuns: 100 }
    );
  });

  /**
   * Feature: auth-system, Property 17: Welcome page displays user information
   * Validates: Requirements 6.3, 6.4
   * 
   * For any authenticated user accessing the welcome page, the rendered page should 
   * contain the user's username and current session information.
   */
  it('Property 17: Welcome page displays user information', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.record({
          userId: fc.uuid(),
          username: fc.string({ minLength: 3, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_]+$/.test(s)),
          email: fc.emailAddress(),
          sessionId: fc.uuid(),
          deviceId: fc.string({ minLength: 5, maxLength: 50 }),
          createdAt: fc.date({ min: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), max: new Date() }),
          expiresAt: fc.date({ min: new Date(), max: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }),
        }),
        async (userData) => {
          vi.clearAllMocks();

          const createdAtStr = userData.createdAt.toISOString();
          const expiresAtStr = userData.expiresAt.toISOString();

          // Mock valid session check - this will be called by AuthContext on mount
          vi.mocked(apiClient.get).mockImplementation((url: string) => {
            if (url === '/auth/session') {
              return Promise.resolve({
                data: {
                  success: true,
                  session: {
                    sessionId: userData.sessionId,
                    userId: userData.userId,
                    deviceId: userData.deviceId,
                  },
                  user: {
                    id: userData.userId,
                    username: userData.username,
                    email: userData.email,
                  },
                },
              });
            }
            if (url === '/user/profile') {
              return Promise.resolve({
                data: {
                  success: true,
                  data: {
                    user: {
                      id: userData.userId,
                      username: userData.username,
                      email: userData.email,
                    },
                    currentSession: {
                      sessionId: userData.sessionId,
                      deviceId: userData.deviceId,
                      createdAt: createdAtStr,
                      expiresAt: expiresAtStr,
                    },
                    activeSessions: [
                      {
                        sessionId: userData.sessionId,
                        deviceId: userData.deviceId,
                        createdAt: createdAtStr,
                        expiresAt: expiresAtStr,
                      },
                    ],
                  },
                },
              });
            }
            return Promise.reject(new Error('Unknown endpoint'));
          });

          const { unmount } = renderWelcome();

          // Wait for profile to load
          await waitFor(() => {
            const welcomeText = screen.queryByText(new RegExp(`Welcome, ${userData.username}!`, 'i'));
            return welcomeText !== null;
          }, { timeout: 10000 });

          // Verify username is displayed
          expect(screen.getByText(userData.username)).toBeInTheDocument();

          // Verify email is displayed
          expect(screen.getByText(userData.email)).toBeInTheDocument();

          // Verify session information is displayed
          expect(screen.getByText(/Current Session/i)).toBeInTheDocument();
          expect(screen.getByText(userData.sessionId)).toBeInTheDocument();
          expect(screen.getByText(userData.deviceId)).toBeInTheDocument();

          // Verify session timestamps are displayed (formatted)
          const createdAtFormatted = userData.createdAt.toLocaleString();
          const expiresAtFormatted = userData.expiresAt.toLocaleString();
          expect(screen.getByText(createdAtFormatted)).toBeInTheDocument();
          expect(screen.getByText(expiresAtFormatted)).toBeInTheDocument();

          unmount();
        }
      ),
      { numRuns: 10 }
    );
  }, 30000);
});

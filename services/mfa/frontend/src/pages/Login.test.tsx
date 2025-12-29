import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import Login from './Login';
import apiClient from '../api/client';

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

describe('Login Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
  });

  const renderLogin = () => {
    return render(
      <BrowserRouter>
        <Login />
      </BrowserRouter>
    );
  };

  describe('Form Validation', () => {
    it('should display error when username/email is empty', async () => {
      renderLogin();

      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/username or email is required/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should display error when password is empty', async () => {
      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/password is required/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should display error when both fields are empty', async () => {
      renderLogin();

      const submitButton = screen.getByRole('button', { name: /login/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/username or email is required/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should not display error when both fields are filled', async () => {
      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });

      // No validation error should be visible before submit
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Error Message Display', () => {
    it('should display error message from API response', async () => {
      const errorMessage = 'Invalid credentials';
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          data: {
            error: {
              message: errorMessage,
            },
          },
        },
      });

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    it('should display generic error for 401 status without message', async () => {
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          status: 401,
        },
      });

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'wrongpassword' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid credentials/i)).toBeInTheDocument();
      });
    });

    it('should display generic error for network errors', async () => {
      vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('Network error'));

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/an error occurred/i)).toBeInTheDocument();
      });
    });

    it('should clear previous error when submitting again', async () => {
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          data: {
            error: {
              message: 'First error',
            },
          },
        },
      });

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('First error')).toBeInTheDocument();
      });

      // Submit again with successful response
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          requiresMFA: true,
          userId: 'user123',
        },
      });

      fireEvent.click(submitButton);

      // Error should be cleared during submission
      await waitFor(() => {
        expect(screen.queryByText('First error')).not.toBeInTheDocument();
      });
    });
  });

  describe('Navigation on Success', () => {
    it('should navigate to MFA verification page on successful login', async () => {
      const userId = 'user123';
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          requiresMFA: true,
          userId,
        },
      });

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/verify-mfa');
      });

      // Should store userId in sessionStorage
      expect(sessionStorage.getItem('pendingUserId')).toBe(userId);
    });

    it('should call login API with correct credentials', async () => {
      const username = 'testuser';
      const password = 'password123';

      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          requiresMFA: true,
          userId: 'user123',
        },
      });

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i);
      const passwordInput = screen.getByLabelText(/password/i);
      const submitButton = screen.getByRole('button', { name: /login/i });

      fireEvent.change(usernameInput, { target: { value: username } });
      fireEvent.change(passwordInput, { target: { value: password } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/auth/login', {
          usernameOrEmail: username,
          password,
        });
      });
    });

    it('should disable form during submission', async () => {
      vi.mocked(apiClient.post).mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      renderLogin();

      const usernameInput = screen.getByLabelText(/username or email/i) as HTMLInputElement;
      const passwordInput = screen.getByLabelText(/password/i) as HTMLInputElement;
      const submitButton = screen.getByRole('button', { name: /login/i }) as HTMLButtonElement;

      fireEvent.change(usernameInput, { target: { value: 'testuser' } });
      fireEvent.change(passwordInput, { target: { value: 'password123' } });
      fireEvent.click(submitButton);

      // Check that inputs and button are disabled during submission
      expect(usernameInput.disabled).toBe(true);
      expect(passwordInput.disabled).toBe(true);
      expect(submitButton.disabled).toBe(true);
      expect(screen.getByText(/logging in\.\.\./i)).toBeInTheDocument();
    });
  });
});

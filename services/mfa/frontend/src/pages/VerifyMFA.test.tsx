import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import VerifyMFA from './VerifyMFA';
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

// Mock crypto.randomUUID
Object.defineProperty(global, 'crypto', {
  value: {
    randomUUID: () => 'test-device-id',
  },
  writable: true,
});

describe('VerifyMFA Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    localStorage.clear();
  });

  const renderVerifyMFA = () => {
    return render(
      <BrowserRouter>
        <AuthProvider>
          <VerifyMFA />
        </AuthProvider>
      </BrowserRouter>
    );
  };

  describe('Code Input Validation', () => {
    it('should display error when MFA code is empty', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      renderVerifyMFA();

      const submitButton = screen.getByRole('button', { name: /verify/i });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/mfa code is required/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should display error when MFA code is not 6 digits', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/mfa code must be 6 digits/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should display error when MFA code contains non-digits', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '12a456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/mfa code must be 6 digits/i)).toBeInTheDocument();
      });

      // Should not call API
      expect(apiClient.post).not.toHaveBeenCalled();
    });

    it('should accept valid 6-digit code', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          user: { id: 'user123', username: 'testuser', email: 'test@example.com' },
          session: { sessionId: 'session123', userId: 'user123', deviceId: 'device123' },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalled();
      });
    });

    it('should only allow digits in input field', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i) as HTMLInputElement;

      fireEvent.change(codeInput, { target: { value: 'abc123def' } });

      // Should only contain digits
      expect(codeInput.value).toBe('123');
    });

    it('should limit input to 6 characters', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i) as HTMLInputElement;

      fireEvent.change(codeInput, { target: { value: '1234567890' } });

      // Should only contain first 6 digits
      expect(codeInput.value).toBe('123456');
    });
  });

  describe('Error Handling', () => {
    it('should display error message from API response', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      const errorMessage = 'Invalid MFA code';
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          data: {
            error: {
              message: errorMessage,
            },
          },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(errorMessage)).toBeInTheDocument();
      });
    });

    it('should display generic error for 401 status without message', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          status: 401,
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/invalid or expired mfa code/i)).toBeInTheDocument();
      });
    });

    it('should display generic error for network errors', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockRejectedValueOnce(new Error('Network error'));

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/an error occurred/i)).toBeInTheDocument();
      });
    });

    it('should clear previous error when submitting again', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockRejectedValueOnce({
        response: {
          data: {
            error: {
              message: 'First error',
            },
          },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText('First error')).toBeInTheDocument();
      });

      // Submit again with successful response
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          user: { id: 'user123', username: 'testuser', email: 'test@example.com' },
          session: { sessionId: 'session123', userId: 'user123', deviceId: 'device123' },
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
    it('should navigate to welcome page on successful verification', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          user: { id: 'user123', username: 'testuser', email: 'test@example.com' },
          session: { sessionId: 'session123', userId: 'user123', deviceId: 'device123' },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/welcome');
      });

      // Should clear pendingUserId from sessionStorage
      expect(sessionStorage.getItem('pendingUserId')).toBeNull();
    });

    it('should call verify-mfa API with correct data', async () => {
      const userId = 'user123';
      sessionStorage.setItem('pendingUserId', userId);
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          user: { id: userId, username: 'testuser', email: 'test@example.com' },
          session: { sessionId: 'session123', userId, deviceId: 'device123' },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/auth/verify-mfa', {
          userId,
          mfaCode: '123456',
          deviceId: 'test-device-id',
        });
      });
    });

    it('should redirect to login if no pending userId', async () => {
      // Don't set pendingUserId
      renderVerifyMFA();

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith('/login');
      });
    });

    it('should disable form during submission', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockImplementationOnce(
        () => new Promise((resolve) => setTimeout(resolve, 100))
      );

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i) as HTMLInputElement;
      const submitButton = screen.getByRole('button', { name: /verify/i }) as HTMLButtonElement;

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      // Check that input and button are disabled during submission
      expect(codeInput.disabled).toBe(true);
      expect(submitButton.disabled).toBe(true);
      expect(screen.getByText(/verifying\.\.\./i)).toBeInTheDocument();
    });

    it('should store deviceId in localStorage if not present', async () => {
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          user: { id: 'user123', username: 'testuser', email: 'test@example.com' },
          session: { sessionId: 'session123', userId: 'user123', deviceId: 'device123' },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(localStorage.getItem('deviceId')).toBe('test-device-id');
      });
    });

    it('should use existing deviceId from localStorage', async () => {
      const existingDeviceId = 'existing-device-id';
      localStorage.setItem('deviceId', existingDeviceId);
      sessionStorage.setItem('pendingUserId', 'user123');
      vi.mocked(apiClient.post).mockResolvedValueOnce({
        data: {
          success: true,
          user: { id: 'user123', username: 'testuser', email: 'test@example.com' },
          session: { sessionId: 'session123', userId: 'user123', deviceId: 'device123' },
        },
      });

      renderVerifyMFA();

      const codeInput = screen.getByLabelText(/mfa code/i);
      const submitButton = screen.getByRole('button', { name: /verify/i });

      fireEvent.change(codeInput, { target: { value: '123456' } });
      fireEvent.click(submitButton);

      await waitFor(() => {
        expect(apiClient.post).toHaveBeenCalledWith('/auth/verify-mfa', {
          userId: 'user123',
          mfaCode: '123456',
          deviceId: existingDeviceId,
        });
      });
    });
  });
});

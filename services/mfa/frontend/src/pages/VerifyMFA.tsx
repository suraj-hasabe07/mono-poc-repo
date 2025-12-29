import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';

function VerifyMFA() {
  const [mfaCode, setMfaCode] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  // Check if we have a pending userId from login
  useEffect(() => {
    const pendingUserId = sessionStorage.getItem('pendingUserId');
    if (!pendingUserId) {
      // No pending login, redirect to login page
      navigate('/login');
    }
  }, [navigate]);

  const validateForm = (): boolean => {
    if (!mfaCode.trim()) {
      setError('MFA code is required');
      return false;
    }
    // Validate 6-digit code
    if (!/^\d{6}$/.test(mfaCode)) {
      setError('MFA code must be 6 digits');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    // Validate form
    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const pendingUserId = sessionStorage.getItem('pendingUserId');
      const deviceId = localStorage.getItem('deviceId') || crypto.randomUUID();
      
      // Store deviceId if it's new
      if (!localStorage.getItem('deviceId')) {
        localStorage.setItem('deviceId', deviceId);
      }

      const response = await apiClient.post('/auth/verify-mfa', {
        userId: pendingUserId,
        mfaCode,
        deviceId,
      });

      console.log('MFA Response:', response.data);

      if (response.data.success) {
        console.log('MFA verification successful, navigating to welcome page');
        // Clear pending userId
        sessionStorage.removeItem('pendingUserId');
        
        // Store session token (it's also set as HTTP-only cookie by the server)
        if (response.data.data.token) {
          localStorage.setItem('sessionToken', response.data.data.token);
        }
        
        // Navigate to welcome page
        navigate('/welcome');
      } else {
        console.log('MFA verification failed');
        setError('MFA verification failed. Please try again.');
      }
    } catch (err: any) {
      // Display error message from API
      if (err.response?.data?.error?.message) {
        setError(err.response.data.error.message);
      } else if (err.response?.status === 401) {
        setError('Invalid or expired MFA code');
      } else {
        setError('An error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleCodeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow digits and limit to 6 characters
    const value = e.target.value.replace(/\D/g, '').slice(0, 6);
    setMfaCode(value);
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Verify MFA</h1>
        <p className="subtitle">
          Enter the 6-digit code from your authenticator app
        </p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="mfaCode">
              MFA Code
            </label>
            <input
              id="mfaCode"
              type="text"
              value={mfaCode}
              onChange={handleCodeChange}
              placeholder="000000"
              maxLength={6}
              className="mfa-input"
              disabled={isLoading}
              autoComplete="off"
              autoFocus
            />
          </div>
          {error && (
            <div className="alert alert-error" role="alert">
              {error}
            </div>
          )}
          <button
            type="submit"
            disabled={isLoading}
            className="btn btn-primary"
          >
            {isLoading ? 'Verifying...' : 'Verify'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default VerifyMFA;

import { useState, FormEvent, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import QRCode from 'qrcode';
import apiClient from '../api/client';

function Register() {
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [mfaSecret, setMfaSecret] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [qrCodeImage, setQrCodeImage] = useState('');
  const [showMfaSetup, setShowMfaSetup] = useState(false);
  const navigate = useNavigate();

  const validateForm = (): boolean => {
    if (!username.trim()) {
      setError('Username is required');
      return false;
    }
    if (!email.trim()) {
      setError('Email is required');
      return false;
    }
    if (!password.trim()) {
      setError('Password is required');
      return false;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return false;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);

    try {
      const response = await apiClient.post('/auth/register', {
        username,
        email,
        password,
      });

      if (response.data.success) {
        // Show MFA setup
        setMfaSecret(response.data.data.mfa.secret);
        setQrCodeUrl(response.data.data.mfa.qrCode);
        setShowMfaSetup(true);
      }
    } catch (err: any) {
      if (err.response?.data?.error?.message) {
        setError(err.response.data.error.message);
      } else if (err.response?.status === 400) {
        setError('Invalid registration data. Please check your inputs.');
      } else if (err.response?.status === 409) {
        setError('Username or email already exists');
      } else {
        setError('An error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinueToLogin = () => {
    navigate('/login');
  };

  // Generate QR code image when qrCodeUrl is set
  useEffect(() => {
    if (qrCodeUrl) {
      QRCode.toDataURL(qrCodeUrl, { width: 250 })
        .then((url: string) => {
          setQrCodeImage(url);
        })
        .catch((err: Error) => {
          console.error('Error generating QR code:', err);
        });
    }
  }, [qrCodeUrl]);

  if (showMfaSetup) {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <h1>Setup Multi-Factor Authentication</h1>
          <p className="subtitle">Scan this QR code with your authenticator app</p>
          
          <div className="mfa-setup">
            {qrCodeImage && (
              <div className="qr-code">
                <img src={qrCodeImage} alt="MFA QR Code" />
              </div>
            )}
            
            <div className="mfa-secret">
              <p><strong>Or enter this code manually:</strong></p>
              <code>{mfaSecret}</code>
            </div>

            <div className="mfa-instructions">
              <h3>Instructions:</h3>
              <ol>
                <li>Download an authenticator app (Google Authenticator, Authy, etc.)</li>
                <li>Scan the QR code or enter the code manually</li>
                <li>Save your secret key in a safe place</li>
                <li>Click continue to login with your new account</li>
              </ol>
            </div>

            <button
              onClick={handleContinueToLogin}
              className="btn btn-primary"
            >
              Continue to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h1>Create Account</h1>
        <p className="subtitle">Sign up for a new account</p>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">
              Username
            </label>
            <input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={isLoading}
              placeholder="Choose a username"
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              placeholder="Enter your email"
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              placeholder="Choose a password (min 8 characters)"
            />
          </div>
          <div className="form-group">
            <label htmlFor="confirmPassword">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={isLoading}
              placeholder="Confirm your password"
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
            {isLoading ? 'Creating Account...' : 'Create Account'}
          </button>
          <div className="auth-link">
            Already have an account? <a href="/login">Login here</a>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Register;

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

interface Session {
  sessionId: string;
  deviceId: string;
  createdAt: string;
  expiresAt: string;
}

interface ProfileData {
  user: {
    id: string;
    username: string;
    email: string;
  };
  currentSession: Session | null;
  activeSessions: Session[];
}

function Welcome() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [profileData, setProfileData] = useState<ProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Fetch user profile only once on mount
    const fetchProfile = async () => {
      try {
        const response = await apiClient.get('/user/profile');
        if (response.data.success) {
          setProfileData(response.data.data);
        } else {
          setError('Failed to load profile');
        }
      } catch (err: any) {
        console.error('Profile fetch error:', err);
        if (err.response?.status === 401) {
          // Session invalid, redirect to login
          logout();
          navigate('/login');
        } else {
          setError('Failed to load profile');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    try {
      const response = await apiClient.post('/auth/logout');
      if (response.data.success) {
        logout();
        navigate('/login');
      } else {
        setError('Failed to logout');
      }
    } catch (err: any) {
      console.error('Logout error:', err);
      setError('Failed to logout');
    }
  };

  const handleLogoutAll = async () => {
    try {
      const response = await apiClient.post('/auth/logout-all');
      if (response.data.success) {
        logout();
        navigate('/login');
      } else {
        setError('Failed to logout from all devices');
      }
    } catch (err: any) {
      console.error('Logout all error:', err);
      setError('Failed to logout from all devices');
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <span className="loading-spinner"></span>
        <span>Loading...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="welcome-container">
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      </div>
    );
  }

  if (!profileData) {
    return (
      <div className="welcome-container">
        <div className="alert alert-error" role="alert">
          No profile data available
        </div>
      </div>
    );
  }

  return (
    <div className="welcome-container">
      <div className="welcome-header">
        <h1>Welcome, {profileData.user.username}!</h1>
        <p className="welcome-subtitle">You're successfully logged in</p>
      </div>
      
      <div className="info-card">
        <h2>Your Profile</h2>
        <div className="info-row">
          <span className="info-label">Username:</span>
          <span className="info-value">{profileData.user.username}</span>
        </div>
        <div className="info-row">
          <span className="info-label">Email:</span>
          <span className="info-value">{profileData.user.email}</span>
        </div>
      </div>

      {profileData.currentSession && (
        <div className="info-card">
          <h2>Current Session</h2>
          <div className="info-row">
            <span className="info-label">Session ID:</span>
            <span className="info-value">{profileData.currentSession.sessionId}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Device ID:</span>
            <span className="info-value">{profileData.currentSession.deviceId}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Created:</span>
            <span className="info-value">{new Date(profileData.currentSession.createdAt).toLocaleString()}</span>
          </div>
          <div className="info-row">
            <span className="info-label">Expires:</span>
            <span className="info-value">{new Date(profileData.currentSession.expiresAt).toLocaleString()}</span>
          </div>
        </div>
      )}

      {profileData.activeSessions && profileData.activeSessions.length > 0 && (
        <div className="info-card">
          <h2>Active Sessions ({profileData.activeSessions.length})</h2>
          {profileData.activeSessions.map((session) => (
            <div key={session.sessionId} className="session-item">
              <div className="info-row">
                <span className="info-label">Device:</span>
                <span className="info-value">{session.deviceId}</span>
              </div>
              <div className="info-row">
                <span className="info-label">Created:</span>
                <span className="info-value">{new Date(session.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="actions-container">
        <button
          onClick={handleLogout}
          className="btn btn-primary"
        >
          Logout
        </button>
        <button
          onClick={handleLogoutAll}
          className="btn btn-danger"
        >
          Logout All Devices
        </button>
      </div>
    </div>
  );
}

export default Welcome;

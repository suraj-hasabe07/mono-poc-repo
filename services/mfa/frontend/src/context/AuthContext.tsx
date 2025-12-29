import { createContext, useState, useContext, ReactNode, useEffect, useCallback } from 'react';
import apiClient from '../api/client';

interface User {
  id: string;
  username: string;
  email: string;
}

interface Session {
  sessionId: string;
  userId: string;
  deviceId: string;
  createdAt: string;
  expiresAt: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  isAuthenticated: boolean;
  login: (user: User, session: Session) => void;
  logout: () => void;
  checkSession: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Login function to set user and session - wrapped in useCallback to prevent re-creation
  const login = useCallback((userData: User, sessionData: Session) => {
    setUser(userData);
    setSession(sessionData);
    setIsAuthenticated(true);
  }, []);

  // Logout function to clear user and session - wrapped in useCallback to prevent re-creation
  const logout = useCallback(() => {
    setUser(null);
    setSession(null);
    setIsAuthenticated(false);
  }, []);

  // Check if current session is valid - wrapped in useCallback to prevent re-creation
  const checkSession = useCallback(async (): Promise<boolean> => {
    try {
      const response = await apiClient.get('/auth/session');
      console.log('Session check response:', response.data);
      
      if (response.data.success && response.data.data) {
        // Session is valid, set authenticated state
        // Note: We don't have user data from this endpoint, but that's okay
        // The Welcome page will fetch the full profile
        setSession(response.data.data);
        setIsAuthenticated(true);
        return true;
      } else {
        setUser(null);
        setSession(null);
        setIsAuthenticated(false);
        return false;
      }
    } catch (error) {
      console.log('Session check failed:', error);
      setUser(null);
      setSession(null);
      setIsAuthenticated(false);
      return false;
    }
  }, []);

  // Check session on mount only
  useEffect(() => {
    checkSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <AuthContext.Provider value={{ user, session, isAuthenticated, login, logout, checkSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}

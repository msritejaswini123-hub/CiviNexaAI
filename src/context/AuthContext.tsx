import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../lib/api';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  unreadNotifications: number;
  currentPath: string;
  navigate: (to: string) => void;
  setSession: (token: string, user: AuthUser) => void;
  refreshUser: () => Promise<void>;
  logout: () => void;
  demoSignIn: (persona: 'ravi' | 'ananya' | 'officer') => Promise<AuthUser>;
  resetDemoState: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname || '/');

  useEffect(() => {
    const onPopState = () => {
      setCurrentPath(window.location.pathname || '/');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((to: string) => {
    const normalized = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname !== normalized) {
      window.history.pushState({}, '', normalized);
    }
    setCurrentPath(normalized);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return;
    try {
      const data = await apiRequest<{ user: AuthUser; unreadNotifications: number }>('/auth/me', { token });
      setUser(data.user);
      setUnreadNotifications(data.unreadNotifications);
    } catch {
      setUser(null);
      setToken(null);
      setUnreadNotifications(0);
    }
  }, [token]);

  const setSession = useCallback((newToken: string, newUser: AuthUser) => {
    setToken(newToken);
    setUser(newUser);
  }, []);

  useEffect(() => {
    if (token) {
      void refreshUser();
    }
  }, [token, refreshUser]);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    setUnreadNotifications(0);
    navigate('/');
  }, [navigate]);

  const demoSignIn = useCallback(
    async (persona: 'ravi' | 'ananya' | 'officer') => {
      const res = await apiRequest<{ token: string; user: AuthUser }>('/auth/demo-login', {
        method: 'POST',
        body: { persona },
      });
      setToken(res.token);
      setUser(res.user);
      return res.user;
    },
    [],
  );

  const resetDemoState = useCallback(async () => {
    if (!token) return;
    await apiRequest('/auth/reset-demo', { method: 'POST', token });
    await refreshUser();
  }, [token, refreshUser]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        unreadNotifications,
        currentPath,
        navigate,
        setSession,
        refreshUser,
        logout,
        demoSignIn,
        resetDemoState,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}

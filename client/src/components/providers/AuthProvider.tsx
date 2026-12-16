'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { AuthUserContext } from '@/types';
import { apiRequest, getAccessToken, setAccessToken } from '@/lib/api';

interface AuthContextValue {
  user: AuthUserContext | null;
  loading: boolean;
  shortlistedIds: string[];
  interestIds: string[];
  refreshUser: () => Promise<void>;
  setSession: (token: string | null) => Promise<void>;
  logout: () => Promise<void>;
  toggleShortlistLocal: (userId: string) => void;
  markInterestSentLocal: (userId: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUserContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [shortlistedIds, setShortlistedIds] = useState<string[]>([]);
  const [interestIds, setInterestIds] = useState<string[]>([]);

  const refreshUser = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await apiRequest<{ success: boolean; data: AuthUserContext }>(
        '/auth/me'
      );
      setUser(res.data);
    } catch {
      try {
        const refreshed = await apiRequest<{
          success: boolean;
          data: { accessToken: string };
        }>('/auth/refresh', { method: 'POST', skipAuth: true });
        setAccessToken(refreshed.data.accessToken);
        const meRes = await apiRequest<{
          success: boolean;
          data: AuthUserContext;
        }>('/auth/me');
        setUser(meRes.data);
      } catch {
        setAccessToken(null);
        setUser(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const setSession = useCallback(
    async (token: string | null) => {
      setAccessToken(token);
      await refreshUser();
    },
    [refreshUser]
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest('/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors during logout
    }
    setAccessToken(null);
    setUser(null);
    setShortlistedIds([]);
    setInterestIds([]);
  }, []);

  const toggleShortlistLocal = useCallback((targetUserId: string) => {
    setShortlistedIds((prev) =>
      prev.includes(targetUserId)
        ? prev.filter((id) => id !== targetUserId)
        : [...prev, targetUserId]
    );
  }, []);

  const markInterestSentLocal = useCallback((targetUserId: string) => {
    setInterestIds((prev) =>
      prev.includes(targetUserId) ? prev : [...prev, targetUserId]
    );
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        shortlistedIds,
        interestIds,
        refreshUser,
        setSession,
        logout,
        toggleShortlistLocal,
        markInterestSentLocal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}

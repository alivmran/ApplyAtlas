'use client';

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AuthUser, QuotaStatus } from '@applyatlas/shared';
import { api } from '@/lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  quota: QuotaStatus | null;
  loading: boolean;
  refreshUser: () => Promise<void>;
  refreshQuota: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  quota: null,
  loading: true,
  refreshUser: async () => {},
  refreshQuota: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [quota, setQuota] = useState<QuotaStatus | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshQuota = useCallback(async () => {
    try {
      const res = await api.get<{ quota: QuotaStatus }>('/api/v1/quotas');
      setQuota(res.quota);
    } catch {
      setQuota(null);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get<{ user: AuthUser }>('/api/v1/auth/me');
      setUser(res.user);
      const qRes = await api.get<{ quota: QuotaStatus }>('/api/v1/quotas');
      setQuota(qRes.quota);
    } catch {
      setUser(null);
      setQuota(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/v1/auth/logout');
    } finally {
      setUser(null);
      setQuota(null);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, quota, loading, refreshUser, refreshQuota, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

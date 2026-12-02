'use client';
import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api, setToken } from './api';

type Ctx = { user: any; loading: boolean; refresh: () => Promise<void>; logout: () => void };
const AuthCtx = createContext<Ctx>({ user: null, loading: true, refresh: async () => {}, logout: () => {} });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    try {
      if (typeof window === 'undefined' || !localStorage.getItem('ms.accessToken')) { setUser(null); return; }
      const r = await api.get<{ user: any }>('/auth/me');
      setUser(r.user);
    } catch {
      setUser(null); setToken(null);
    } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);
  function logout() { setToken(null); setUser(null); window.location.href = '/'; }

  return <AuthCtx.Provider value={{ user, loading, refresh, logout }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);
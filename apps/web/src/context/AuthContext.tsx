"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { apiFetch } from '@/lib/api';
import { setAccessToken } from '@/lib/authToken';

export type Role =
  | 'SUPER_ADMIN'
  | 'OPS_ADMIN'
  | 'FINANCE_ADMIN'
  | 'SUPPORT_AGENT'
  | 'ONBOARDING_OFFICER'
  | 'REPORTING_ONLY'
  | 'COMPANY_ADMIN'
  | 'ONFIELD_ATTENDANT'
  | 'DRIVER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  companyId?: string | null;
  permissions?: string[];
}

export type SignupInput =
  | { role: 'DRIVER'; name: string; email: string; password: string; phone?: string }
  | { role: 'COMPANY_ADMIN'; name: string; email: string; password: string; phone?: string; companyName: string };

interface AuthContextValue {
  user: AuthUser | null;
  status: 'loading' | 'authenticated' | 'unauthenticated';
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (data: SignupInput) => Promise<AuthUser>;
  loginWithGoogleSession: (googleSessionData: { accessToken: string; email: string; name?: string; avatarUrl?: string; requestedRole?: Role }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  updateProfile: (data: { name?: string; phone?: string }) => Promise<AuthUser>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading');

  useEffect(() => {
    // No access token survives a hard refresh (it's memory-only, see authToken.ts), so on
    // mount we don't know yet whether there's a valid session - apiFetch's built-in 401
    // retry silently exchanges the httpOnly refresh cookie for a fresh access token.
    (async () => {
      try {
        const data = await apiFetch<{ user: AuthUser }>('/auth/me');
        setUser(data.user);
        setStatus('authenticated');
      } catch {
        setStatus('unauthenticated');
      }
    })();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ accessToken: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const signup = useCallback(async (input: SignupInput) => {
    const { role, ...body } = input;
    // Backend API path stays /auth/signup/provider - only the role identifier changed.
    const path = role === 'COMPANY_ADMIN' ? '/auth/signup/provider' : '/auth/signup/driver';
    const data = await apiFetch<{ accessToken: string; user: AuthUser }>(path, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    setAccessToken(data.accessToken);
    setUser(data.user);
    setStatus('authenticated');
    return data.user;
  }, []);

  const loginWithGoogleSession = useCallback(
    async (googleSessionData: { accessToken: string; email: string; name?: string; avatarUrl?: string; requestedRole?: Role }) => {
      const data = await apiFetch<{ accessToken: string; user: AuthUser }>('/auth/google', {
        method: 'POST',
        body: JSON.stringify(googleSessionData),
      });
      setAccessToken(data.accessToken);
      setUser(data.user);
      setStatus('authenticated');
      return data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' });
    } finally {
      setAccessToken(null);
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const updateProfile = useCallback(async (data: { name?: string; phone?: string }) => {
    const res = await apiFetch<{ user: AuthUser }>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(data),
    });
    setUser((prev) => (prev ? { ...prev, ...res.user } : res.user));
    return res.user;
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    // Revokes every other session (see backend auth.service.ts::changeOwnPassword) - the
    // in-memory access token used for *this* request stays valid until it naturally
    // expires, so no forced logout here, but any other device/tab will need to log in again.
    await apiFetch('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, status, login, signup, loginWithGoogleSession, logout, updateProfile, changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

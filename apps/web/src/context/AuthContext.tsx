"use client";

import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { setAccessToken } from '@/lib/authToken';

export type Role = 'SUPER_ADMIN' | 'PROVIDER' | 'DRIVER';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface AuthContextValue {
  user: AuthUser | null;
  status: 'loading' | 'authenticated' | 'unauthenticated';
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [status, setStatus] = useState<'loading' | 'authenticated' | 'unauthenticated'>('loading');

  useEffect(() => {
    // MVP Frontend-only Mock: Start unauthenticated by default.
    setStatus('unauthenticated');
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    // MVP Frontend-only Mock: Simulate network delay
    await new Promise(r => setTimeout(r, 1000));
    
    // Assign role based on email for the demo
    let role: Role = 'PROVIDER';
    if (email.trim().toLowerCase().startsWith('admin')) {
      role = 'SUPER_ADMIN';
    }

    const mockUser: AuthUser = {
      id: 'mock-user-123',
      name: role === 'SUPER_ADMIN' ? 'Admin User' : 'Provider User',
      email: email,
      role: role
    };

    // MVP Frontend-only Mock: Set the cookie manually since we have no backend to set it
    document.cookie = `ps_role_hint=${role}; path=/`;

    setAccessToken('mock-jwt-token');
    setUser(mockUser);
    setStatus('authenticated');
    return mockUser;
  }, []);

  const logout = useCallback(async () => {
    // MVP Frontend-only Mock: Clear the cookie
    document.cookie = 'ps_role_hint=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
    setAccessToken(null);
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  return <AuthContext.Provider value={{ user, status, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

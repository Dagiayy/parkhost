"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, type Role } from '@/context/AuthContext';

const PORTAL_FOR: Record<Role, string> = {
  SUPER_ADMIN: '/admin',
  COMPANY_ADMIN: '/provider',
  ONFIELD_ATTENDANT: '/login', // Attendants use the mobile app, no web portal
  DRIVER: '/login',
};

/** Client-side backstop behind the edge middleware: catches sessions that were
 * revoked/expired server-side after the role-hint cookie was already set. */
export function RoleGuard({ allow, children }: { allow: Role[]; children: React.ReactNode }) {
  const { user, status } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return;
    if (status === 'unauthenticated' || !user) {
      router.replace('/login');
      return;
    }
    if (!allow.includes(user.role)) {
      router.replace(PORTAL_FOR[user.role]);
    }
  }, [status, user, allow, router]);

  if (status !== 'authenticated' || !user || !allow.includes(user.role)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-slate-400 text-sm">Loading…</div>
      </div>
    );
  }

  return <>{children}</>;
}

"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Loader2, ShieldAlert } from 'lucide-react';

const ADMIN_ROLES = [
  'SUPER_ADMIN',
  'OPS_ADMIN',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
  'ONBOARDING_OFFICER',
  'REPORTING_ONLY',
];

function getPortalRouteForUser(role: string): string {
  if (ADMIN_ROLES.includes(role)) return '/admin';
  if (role === 'COMPANY_ADMIN') return '/provider';
  if (role === 'ONFIELD_ATTENDANT') return '/provider/entry';
  return '/driver';
}

function AuthCallbackInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { loginWithGoogleSession } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let processed = false;

    async function processGoogleAuth(accessToken: string) {
      if (processed) return;
      processed = true;

      try {
        // email/name/role are never taken from the client - the backend re-derives
        // identity by verifying accessToken against Supabase itself, and Google login
        // always lands as DRIVER (see auth.service.ts::loginWithGoogle).
        const user = await loginWithGoogleSession({ accessToken });

        const target = searchParams.get('redirect') || getPortalRouteForUser(user.role);
        router.replace(target);
      } catch (err: any) {
        setError(err.message ?? 'Failed to authenticate with ParkSpot server.');
      }
    }

    async function attemptAuth() {
      // 1. Direct Hash Fragment Check (#access_token=...)
      if (typeof window !== 'undefined' && window.location.hash) {
        const hashParams = new URLSearchParams(window.location.hash.substring(1));
        const accessToken = hashParams.get('access_token');
        const hashError = hashParams.get('error_description') || hashParams.get('error');

        if (hashError) {
          setError(decodeURIComponent(hashError));
          return;
        }

        if (accessToken) {
          await processGoogleAuth(accessToken);
          return;
        }
      }

      // 2. PKCE Code Check (?code=...)
      const code = searchParams.get('code');
      if (code) {
        const { data, error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
        if (exchangeError) {
          setError(exchangeError.message);
          return;
        }
        if (data.session) {
          await processGoogleAuth(data.session.access_token);
          return;
        }
      }

      // 3. Supabase Auth State Change / Active Session Check
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await processGoogleAuth(session.access_token);
        return;
      }
    }

    attemptAuth();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session && !processed) {
        await processGoogleAuth(session.access_token);
      }
    });

    const timeout = setTimeout(() => {
      if (!processed) {
        setError('Google authentication session was not received. Please verify your Supabase Anon key or Google Client settings.');
      }
    }, 10000);

    return () => {
      subscription.unsubscribe();
      clearTimeout(timeout);
    };
  }, [loginWithGoogleSession, router, searchParams]);

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl text-center space-y-4">
          <div className="w-12 h-12 bg-rose-500/10 text-rose-400 rounded-2xl flex items-center justify-center mx-auto border border-rose-500/20">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-white">Authentication Error</h1>
          <p className="text-slate-400 text-xs">{error}</p>
          <button
            onClick={() => router.replace('/login')}
            className="w-full py-3 bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs rounded-xl transition-colors"
          >
            Return to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="text-center space-y-3">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400 mx-auto" />
        <p className="text-slate-300 font-bold text-sm">Completing Google Authentication…</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-400" />
      </div>
    }>
      <AuthCallbackInner />
    </Suspense>
  );
}

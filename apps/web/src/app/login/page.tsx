"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertCircle, Lock, Mail, ArrowRight } from 'lucide-react';
import { useAuth, type AuthUser } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';

const ADMIN_PORTAL_ROLES: AuthUser['role'][] = [
  'SUPER_ADMIN',
  'OPS_ADMIN',
  'FINANCE_ADMIN',
  'SUPPORT_AGENT',
  'ONBOARDING_OFFICER',
  'REPORTING_ONLY',
];

function portalPathFor(role: AuthUser['role']): string | null {
  if (ADMIN_PORTAL_ROLES.includes(role)) return '/admin';
  if (role === 'COMPANY_ADMIN') return '/provider';
  return null;
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, status, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [switching, setSwitching] = useState(false);

  const authedPortal = status === 'authenticated' && user ? portalPathFor(user.role) : undefined;
  const showDriverNotice = status === 'authenticated' && user && !authedPortal;

  useEffect(() => {
    if (!authedPortal || !justSubmitted) return;
    const redirect = searchParams.get('redirect');
    router.replace(redirect && redirect.startsWith(authedPortal) ? redirect : authedPortal);
  }, [authedPortal, justSubmitted, router, searchParams]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    setJustSubmitted(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSwitchAccount() {
    setSwitching(true);
    try {
      await logout();
    } finally {
      setSwitching(false);
    }
  }

  if (authedPortal && !justSubmitted) {
    return (
      <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl text-center">
        <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-emerald-500/20">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">You&apos;re Signed In</h1>
        <p className="text-slate-400 text-sm mb-6">
          {user?.name} ({user?.email}) is signed in as <span className="font-semibold text-emerald-400">{user?.role}</span>.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => router.replace(authedPortal)}
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2"
          >
            Continue to Portal <ArrowRight className="w-4 h-4" />
          </button>
          <button
            onClick={handleSwitchAccount}
            disabled={switching}
            className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 font-bold text-sm rounded-xl transition-colors"
          >
            {switching ? 'Signing out…' : 'Switch Account'}
          </button>
        </div>
      </div>
    );
  }

  if (showDriverNotice) {
    return (
      <div className="max-w-md w-full bg-slate-900/90 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl text-center">
        <div className="w-14 h-14 bg-amber-500/10 text-amber-400 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-amber-500/20">
          <ShieldCheck className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-white mb-2">Signed In</h1>
        <p className="text-slate-400 text-sm mb-6">
          {user?.role === 'ONFIELD_ATTENDANT'
            ? 'Attendant accounts use the ParkHost mobile terminal.'
            : 'Driver accounts access reservations via the ParkSpot mobile app.'}
        </p>
        <button
          onClick={handleSwitchAccount}
          disabled={switching}
          className="w-full py-3 bg-white/5 border border-white/10 hover:bg-white/10 text-slate-300 font-bold text-sm rounded-xl transition-colors"
        >
          {switching ? 'Signing out…' : 'Sign Out'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md w-full bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
      <div className="text-center mb-8">
        <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-white">Sign In to ParkHost</h1>
        <p className="text-slate-400 mt-1 text-xs font-semibold">Super Admin & Facility Operator Portal</p>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold p-4">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder="you@parkhost.com"
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
            Password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
              placeholder="••••••••"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full mt-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/25"
        >
          {submitting ? 'Authenticating…' : 'Sign In'}
        </button>
      </form>

      <div className="my-6 flex items-center">
        <div className="flex-1 h-px bg-white/10" />
        <span className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">SIGN IN WITH GOOGLE</span>
        <div className="flex-1 h-px bg-white/10" />
      </div>

      <div className="space-y-2.5">
        <button
          onClick={async () => {
            try {
              const { signInWithGoogleWeb } = await import('@/lib/supabase');
              await signInWithGoogleWeb(undefined, 'SUPER_ADMIN');
            } catch (err: any) {
              setError(err.message ?? 'Google Sign-In failed');
            }
          }}
          className="w-full py-2.5 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-md"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          Google Sign In as Super Admin
        </button>

        <button
          onClick={async () => {
            try {
              const { signInWithGoogleWeb } = await import('@/lib/supabase');
              await signInWithGoogleWeb(undefined, 'COMPANY_ADMIN');
            } catch (err: any) {
              setError(err.message ?? 'Google Sign-In failed');
            }
          }}
          className="w-full py-2.5 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-md"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          Google Sign In as Facility Operator
        </button>

        <button
          onClick={async () => {
            try {
              const { signInWithGoogleWeb } = await import('@/lib/supabase');
              await signInWithGoogleWeb(undefined, 'DRIVER');
            } catch (err: any) {
              setError(err.message ?? 'Google Sign-In failed');
            }
          }}
          className="w-full py-2.5 bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2.5 shadow-md"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
          </svg>
          Google Sign In as Driver
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-slate-400 font-medium">
        Need a new operator workspace?{' '}
        <a href="/signup" className="font-bold text-emerald-400 hover:underline">
          Register Organization
        </a>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-emerald-600/20 via-indigo-600/10 to-transparent blur-[120px] pointer-events-none rounded-full" />
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

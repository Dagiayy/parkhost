"use client";

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertCircle } from 'lucide-react';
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
  return null; // DRIVER/ONFIELD_ATTENDANT have no web portal - access is via the mobile apps
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, status, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // Only auto-redirect right after an explicit submit on *this* page - not just because
  // a leftover session (e.g. a different role logged in earlier in this same browser,
  // sharing the localhost cookie jar) silently re-authenticated on mount. Otherwise
  // there's no way to reach the form to sign in as someone else: the effect below would
  // bounce you straight back to your old portal before you could type anything.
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
      // Redirect (or the driver notice below) follows from the `user`/`status`
      // change above - this component re-renders and the effect handles it.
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
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-100 p-8 text-center">
        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">You&apos;re already signed in</h1>
        <p className="text-slate-600 mb-6">
          {user?.name} ({user?.email}) is signed in as <span className="font-semibold">{user?.role}</span>.
        </p>
        <div className="flex flex-col gap-3">
          <button
            onClick={() => router.replace(authedPortal)}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2.5 rounded-lg transition-colors"
          >
            Continue to dashboard
          </button>
          <button
            onClick={handleSwitchAccount}
            disabled={switching}
            className="w-full bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-medium py-2.5 rounded-lg transition-colors"
          >
            {switching ? 'Signing out…' : 'Not you? Sign out'}
          </button>
        </div>
      </div>
    );
  }

  if (showDriverNotice) {
    return (
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-100 p-8 text-center">
        <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-lg flex items-center justify-center mx-auto mb-6">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">You&apos;re signed in</h1>
        <p className="text-slate-600 mb-6">
          {user?.role === 'ONFIELD_ATTENDANT'
            ? 'Attendant accounts use the ParkHost attendant mobile app, not the web dashboard.'
            : "Driver accounts don't have a web dashboard yet - open the ParkSpot mobile app to continue."}
        </p>
        <button
          onClick={handleSwitchAccount}
          disabled={switching}
          className="w-full bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 text-slate-700 font-medium py-2.5 rounded-lg transition-colors"
        >
          {switching ? 'Signing out…' : 'Not you? Sign out'}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-md w-full bg-white rounded-2xl shadow-xl border border-slate-100 p-8">
      <div className="text-center mb-8">
        <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center mx-auto mb-4">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Sign in to ParkSpot</h1>
        <p className="text-slate-500 mt-1 text-sm">Super Admin and Provider portals</p>
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 text-red-700 text-sm px-4 py-3">
          <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow"
            placeholder="you@parkspot.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium text-slate-700 mb-1">
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-shadow"
            placeholder="••••••••"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors"
        >
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Don&apos;t have an account?{' '}
        <a href="/signup" className="font-medium text-indigo-600 hover:text-indigo-700">
          Sign up
        </a>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}

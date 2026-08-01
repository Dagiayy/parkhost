"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, AlertCircle, Building2, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ApiError } from '@/lib/api';

type SignupRole = 'DRIVER' | 'COMPANY_ADMIN';

export default function SignupPage() {
  const router = useRouter();
  const { signup } = useAuth();
  const [role, setRole] = useState<SignupRole>('COMPANY_ADMIN');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user =
        role === 'COMPANY_ADMIN'
          ? await signup({ role: 'COMPANY_ADMIN', name, email, password, phone: phone || undefined, companyName })
          : await signup({ role: 'DRIVER', name, email, password, phone: phone || undefined });

      router.replace(user.role === 'COMPANY_ADMIN' ? '/provider' : '/login');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden my-8">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-gradient-to-tr from-emerald-600/20 via-indigo-600/10 to-transparent blur-[120px] pointer-events-none rounded-full" />
      
      <div className="max-w-md w-full bg-slate-900/80 backdrop-blur-2xl border border-white/10 rounded-3xl p-8 shadow-2xl relative z-10">
        <div className="text-center mb-8">
          <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-white">Create ParkHost Account</h1>
          <p className="text-slate-400 mt-1 text-xs font-semibold">Operator Organization & Driver Registration</p>
        </div>

        {/* Role Toggle Tabs */}
        <div className="flex bg-slate-950/60 p-1.5 rounded-2xl border border-white/10 mb-6">
          <button
            type="button"
            onClick={() => setRole('COMPANY_ADMIN')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              role === 'COMPANY_ADMIN'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" /> Parking Operator
          </button>
          <button
            type="button"
            onClick={() => setRole('DRIVER')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${
              role === 'DRIVER'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" /> Driver Account
          </button>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-semibold p-4">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              id="name"
              type="text"
              required
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="Jane Doe"
            />
          </div>

          {role === 'COMPANY_ADMIN' && (
            <div>
              <label htmlFor="companyName" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Organization / Company Name
              </label>
              <input
                id="companyName"
                type="text"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
                placeholder="Downtown Parking Operations"
              />
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="you@parkhost.com"
            />
          </div>

          <div>
            <label htmlFor="phone" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Phone Number <span className="text-slate-500 font-normal lowercase">(optional)</span>
            </label>
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="+251 9XX XXX XXX"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="At least 8 characters"
            />
          </div>

          <div>
            <label htmlFor="confirmPassword" className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-emerald-500"
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full mt-2 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 disabled:opacity-60 text-white font-bold text-sm rounded-xl transition-all shadow-lg shadow-emerald-500/25"
          >
            {submitting ? 'Registering...' : 'Register Workspace'}
          </button>
        </form>

        {role === 'DRIVER' && (
          <>
            <div className="my-6 flex items-center">
              <div className="flex-1 h-px bg-white/10" />
              <span className="px-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest">OR</span>
              <div className="flex-1 h-px bg-white/10" />
            </div>

            <button
              onClick={async () => {
                try {
                  const { signInWithGoogleWeb } = await import('@/lib/supabase');
                  await signInWithGoogleWeb();
                } catch (err: any) {
                  setError(err.message ?? 'Google Sign-Up failed');
                }
              }}
              className="w-full py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white font-bold text-sm rounded-xl transition-all flex items-center justify-center gap-3 shadow-md"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              Sign Up with Google
            </button>
          </>
        )}

        <p className="mt-6 text-center text-xs text-slate-400 font-medium">
          Already registered?{' '}
          <a href="/login" className="font-bold text-emerald-400 hover:underline">
            Sign In
          </a>
        </p>
      </div>
    </div>
  );
}

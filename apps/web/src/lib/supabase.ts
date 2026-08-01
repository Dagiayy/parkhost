import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://purnfskxaqlgfrnmrtwo.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InB1cm5mc2t4YXFsZ2Zybm1ydHdvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODU1MTc0ODUsImV4cCI6MjEwMTA5MzQ4NX0.KIMUSKUMv_S73I47fDrUFH8-JNDivmVuBwxTOiXnDZU';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export async function signInWithGoogleWeb(redirectTo?: string, role?: string) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001';
  const params = new URLSearchParams();
  if (redirectTo) params.set('redirect', redirectTo);
  if (role) params.set('role', role);

  const queryString = params.toString() ? `?${params.toString()}` : '';
  const callbackUrl = `${origin}/auth/callback${queryString}`;

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: callbackUrl,
      queryParams: {
        access_type: 'offline',
        prompt: 'consent',
      },
    },
  });

  if (error) throw error;
  return data;
}

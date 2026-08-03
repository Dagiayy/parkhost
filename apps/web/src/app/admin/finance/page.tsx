"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Consolidated into /admin/revenue (Financial Management) - this page's refunds queue
// and operator settlements were both superseded by tabs there, plus a transaction
// ledger, revenue analytics, cash reconciliation, and financial configuration that never
// existed here. Kept as a redirect (not deleted) so old bookmarks/links still land
// somewhere real instead of 404ing.
export default function FinancePageRedirect() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/admin/revenue');
  }, [router]);
  return <div className="max-w-5xl mx-auto py-24 text-center text-slate-400 text-sm font-medium">Redirecting to Financial Management…</div>;
}

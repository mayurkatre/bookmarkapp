'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { Chrome } from 'lucide-react';
import { createBrowserClient } from '@/lib/supabase/client';

export default function LoginPage() {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextPath = searchParams.get('next') ?? '/dashboard';
  const oauthError = searchParams.get('error');

  const signInWithGoogle = async () => {
    setLoading(true);
    setError(null);

    try {
      const supabase = createBrowserClient();
      const redirectUrl = `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`;

      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          queryParams: {
            prompt: 'select_account'
          }
        }
      });

      if (signInError) {
        setError(signInError.message);
      }
    } catch {
      setError('Unable to start Google sign-in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-semibold tracking-tight">Smart Bookmark Manager</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in with Google to access your private bookmarks.</p>

        <button
          type="button"
          onClick={signInWithGoogle}
          disabled={loading}
          className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Chrome className="h-4 w-4" aria-hidden="true" />
          {loading ? 'Redirecting…' : 'Continue with Google'}
        </button>

        {oauthError ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            Authentication failed. Please try signing in again.
          </p>
        ) : null}

        {error ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>
        ) : null}
      </section>
    </main>
  );
}

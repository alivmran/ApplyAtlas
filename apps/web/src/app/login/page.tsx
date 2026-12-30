'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Compass } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/api/v1/auth/login', { email, password });
      await refreshUser();
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-center items-center px-5 py-12"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
    >
      <div className="w-full max-w-md space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 font-semibold text-base tracking-tight">
          <Compass className="h-5 w-5" style={{ color: 'var(--accent)' }} strokeWidth={1.75} />
          <span>ApplyAtlas</span>
        </Link>

        <div className="surface-panel rounded-xl p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">Sign in to your workspace</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Access your protected Master Profile, tailored diffs, and global checklists.
            </p>
          </div>

          {error && (
            <div
              className="rounded-md p-3 text-xs"
              style={{
                backgroundColor: 'var(--danger-bg)',
                border: '1px solid var(--danger-border)',
                color: 'var(--danger-ink)',
              }}
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email" className="block text-xs font-medium">
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@university.edu.pk"
                className="input-field w-full rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password" className="block text-xs font-medium">
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="input-field w-full rounded-md px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full rounded-md py-2.5 text-sm font-medium"
            >
              {loading ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setEmail('demo@applyatlas.app');
              setPassword('ApplyAtlas2026!');
            }}
            className="btn-secondary w-full rounded-md py-2 text-xs font-medium"
          >
            Fill seeded demo account (demo@applyatlas.app)
          </button>

          <div className="relative py-1">
            <div className="border-t" style={{ borderColor: 'var(--border-hairline)' }} />
          </div>

          <a
            href={`${api.baseUrl}/api/v1/auth/google`}
            className="btn-secondary block w-full rounded-md py-2 text-center text-sm font-medium"
          >
            Continue with Google
          </a>

          <p className="text-xs text-center" style={{ color: 'var(--ink-secondary)' }}>
            New to ApplyAtlas?{' '}
            <Link href="/register" className="font-semibold underline" style={{ color: 'var(--accent)' }}>
              Create a free account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Compass } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/components/AuthProvider';

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await api.post('/api/v1/auth/register', { name, email, password });
      await refreshUser();
      router.push('/profile');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Could not create your account. Check password rules and try again.'
      );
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
            <h1 className="text-xl font-semibold tracking-tight">Create your free ApplyAtlas account</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--ink-secondary)' }}>
              Free tier includes daily AI tailoring, URL extraction quotas, and unlimited checklists.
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
              <label htmlFor="reg-name" className="block text-xs font-medium">
                Full name
              </label>
              <input
                id="reg-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ayesha Tariq"
                className="input-field w-full rounded-md px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="block text-xs font-medium">
                Email address
              </label>
              <input
                id="reg-email"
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
              <label htmlFor="reg-password" className="block text-xs font-medium">
                Password
              </label>
              <input
                id="reg-password"
                type="password"
                required
                minLength={10}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 10 chars, upper, lower & number"
                className="input-field w-full rounded-md px-3 py-2 text-sm"
              />
              <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                Hashed with Argon2id. Minimum 10 characters with uppercase, lowercase, and a digit.
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full rounded-md py-2.5 text-sm font-medium"
            >
              {loading ? 'Creating account...' : 'Create account & set up Master Profile'}
            </button>
          </form>

          <p className="text-xs text-center" style={{ color: 'var(--ink-secondary)' }}>
            Already have an account?{' '}
            <Link href="/login" className="font-semibold underline" style={{ color: 'var(--accent)' }}>
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

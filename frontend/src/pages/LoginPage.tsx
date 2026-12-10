import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { ApiClientError } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDemoLogin(demoEmail: string, demoPassword: string) {
    setError(null);
    setSubmitting(true);
    try {
      await login(demoEmail, demoPassword);
      navigate('/');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Demo login unavailable');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      {/* Left dark editorial panel */}
      <div className="hidden flex-col justify-between bg-[#1B2023] p-12 text-white md:flex">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0D6E4E]/25 px-3 py-1 text-xs font-medium text-emerald-300 ring-1 ring-[#0D6E4E]/40">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            StagePass Ticketing Portal
          </span>
        </div>

        <div className="max-w-md space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Event ticket booking &amp; seat control
          </h2>
          <p className="text-sm leading-relaxed text-slate-300">
            Browse upcoming concerts, conferences, sports, and theatre with atomic seat locking and
            instant cancellation.
          </p>

          {/* 3-step timeline bar */}
          <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-4">
            <div className="relative grid grid-cols-3 text-center">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-[16.67%] right-[16.67%] top-1.5 h-px bg-white/15"
              />
              <div className="relative flex flex-col items-center gap-2.5">
                <span className="h-3 w-3 rounded-full bg-[#0D6E4E] ring-4 ring-[#0D6E4E]/30" />
                <span className="text-[11px] text-slate-300">1 · Browse events</span>
              </div>
              <div className="relative flex flex-col items-center gap-2.5">
                <span className="h-3 w-3 rounded-full bg-amber-400 ring-4 ring-amber-400/20" />
                <span className="text-[11px] text-slate-300">2 · Lock seats</span>
              </div>
              <div className="relative flex flex-col items-center gap-2.5">
                <span className="h-3 w-3 rounded-full bg-slate-400 ring-4 ring-slate-400/20" />
                <span className="text-[11px] text-slate-300">3 · Instant pass</span>
              </div>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-400">
          All timestamps stored in UTC and displayed in IST (Asia/Kolkata).
        </p>
      </div>

      {/* Right clean white form panel */}
      <div className="flex items-center justify-center bg-white px-6 py-12">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500 mb-6">
            Use your portal email and password to continue.
          </p>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-slate-700 mb-1">
                Email address <span className="text-rose-500">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Password <span className="text-rose-500">*</span>
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-[#0D6E4E] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E]/20"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#0D6E4E] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#0A5A40] focus:outline-none focus:ring-2 focus:ring-[#0D6E4E] focus:ring-offset-2 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-600">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-[#0D6E4E] hover:underline">
              Create one
            </Link>
          </p>

          <div className="mt-6 border-t border-slate-200 pt-5">
            <p className="mb-2.5 text-xs text-slate-500">
              Quick Demo · Click a role to enter without signing up
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin('demo@eventbook.local', 'DemoUser123!')}
                className="rounded-lg border border-[#0D6E4E]/40 bg-emerald-50 px-3 py-2 text-xs font-semibold text-[#0D6E4E] hover:bg-emerald-100 disabled:opacity-60 transition-colors"
              >
                Demo Member
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleDemoLogin('admin@eventbook.local', 'ChangeMe123!')}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-60 transition-colors"
              >
                Demo Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

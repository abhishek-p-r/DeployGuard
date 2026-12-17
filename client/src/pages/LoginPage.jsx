import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock, Mail, ArrowRight, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      });
      toast.success(`Welcome back, ${user.name}!`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to sign in. Please verify your credentials.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-12">
      <div className="dg-card w-full max-w-md border-slate-800 p-7 sm:p-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Sign in to DeployGuard</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Access your deployment configurations, risk assessments, and simulation pipelines.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-500/35 bg-red-500/10 p-3.5 text-sm text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label htmlFor="email" className="dg-label">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="developer@deployguard.dev"
                className="dg-input pl-10"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="dg-label">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="dg-input pl-10"
              />
            </div>
          </div>

          <button type="submit" disabled={submitting} className="dg-btn-primary w-full py-2.5">
            {submitting ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-5 rounded-lg border border-slate-800 bg-navy-950/70 p-3 text-xs text-slate-400">
          <p className="font-semibold text-slate-300">Demo Accounts (Seeded)</p>
          <div className="mt-1.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setForm({ email: 'alex@deployguard.dev', password: 'Dev@123456' });
                setError('');
              }}
              className="rounded border border-slate-700 bg-navy-850 px-2 py-1 text-[11px] text-blue-300 hover:border-blue-500/50"
            >
              Use Developer Demo
            </button>
            <button
              type="button"
              onClick={() => {
                setForm({ email: 'admin@deployguard.dev', password: 'Admin@1234' });
                setError('');
              }}
              className="rounded border border-slate-700 bg-navy-850 px-2 py-1 text-[11px] text-violet-300 hover:border-violet-500/50"
            >
              Use Admin Demo
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-blue-400 hover:text-blue-300">
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}

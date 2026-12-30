'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  GraduationCap,
  Lightbulb,
  Lock,
  Mail,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getErrorMessage } from '@/lib/api';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

const STAGES = [
  {
    icon: Sparkles,
    step: 'Stage 1',
    title: 'Instant Syntax & Typo Detection',
    desc: 'Pinpoints exact line issues before frustration builds.',
  },
  {
    icon: Lightbulb,
    step: 'Stage 2',
    title: 'Adaptive Guided Hints',
    desc: 'Targeted conceptual nudges instead of giving away answers.',
  },
  {
    icon: ShieldAlert,
    step: 'Stage 3',
    title: 'Smart Educator Escalation',
    desc: 'Alerts mentors automatically after repeated stalls.',
  },
];

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const expired = searchParams.get('expired') === '1';

  const { login, getHomeRoute } = useAuth();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const next: typeof errors = {};
    if (!email.trim()) {
      next.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (!password) {
      next.password = 'Password is required.';
    } else if (password.length < 6) {
      next.password = 'Password must be at least 6 characters.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setErrors({});
    try {
      const user = await login({ email: email.trim(), password });
      toast.success(`Welcome back, ${user.name}!`);
      router.replace(getHomeRoute(user.role));
    } catch (err) {
      setErrors({ form: getErrorMessage(err, 'Invalid email or password.') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-6">
      <div>
        <Link href="/" className="inline-flex items-center gap-2.5 lg:hidden">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/30">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Adaptive LMS
          </span>
        </Link>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 lg:mt-0 dark:text-white">
          Welcome back
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-[15px] dark:text-slate-400">
          Sign in with your account to access your role-based learning workspace.
        </p>
      </div>

      {expired && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Your session expired. Please sign in again to continue.</span>
        </div>
      )}

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="you@institution.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />

          <Input
            label="Password"
            type="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
            required
          />

          {errors.form && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errors.form}</span>
            </div>
          )}

          <Button
            type="submit"
            className="w-full"
            size="lg"
            isLoading={submitting}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Sign in
          </Button>
        </form>

        <div className="mt-6 flex items-center justify-center gap-5 border-t border-slate-100 pt-5 text-xs font-medium text-slate-400 dark:border-slate-800">
          <span className="inline-flex items-center gap-1.5">
            <Mail className="h-3.5 w-3.5" /> JWT Auth
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5" /> 4-Role RBAC
          </span>
        </div>
      </div>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Don&apos;t have an account?{' '}
        <Link
          href="/register"
          className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          Create one now
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#f8fafc] lg:grid-cols-12 dark:bg-slate-950">
      {/* Left Branded Visual Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-800 p-12 text-white lg:col-span-5 lg:flex xl:col-span-6">
        <div className="pointer-events-none absolute -top-24 -right-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-violet-400/20 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Adaptive LMS</span>
        </Link>

        <div className="relative my-12 max-w-lg space-y-6">
          <h2 className="text-3xl leading-tight font-extrabold tracking-tight xl:text-4xl">
            3-Stage Adaptive AI Feedback for Every Learner
          </h2>
          <p className="text-[15px] leading-relaxed text-indigo-100">
            Turn coding errors into breakthroughs with real-time diagnostics, progressive hints,
            and proactive educator escalation alerts.
          </p>

          <div className="space-y-3.5 pt-2">
            {STAGES.map(({ icon: Icon, step, title, desc }) => (
              <div
                key={step}
                className="flex items-start gap-3.5 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                  <Icon className="h-4 w-4 text-white" />
                </div>
                <div>
                  <p className="text-xs font-semibold tracking-wider text-indigo-200 uppercase">
                    {step}
                  </p>
                  <p className="text-sm font-bold text-white">{title}</p>
                  <p className="mt-0.5 text-xs text-indigo-100">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-indigo-200">
          Adaptive LMS &middot; Next.js + FastAPI + PostgreSQL
        </p>
      </div>

      {/* Right Form Panel */}
      <div className="relative flex flex-col items-center justify-center px-4 py-12 sm:px-8 lg:col-span-7 xl:col-span-6">
        <div className="absolute top-4 right-4 sm:top-6 sm:right-6">
          <ThemeToggle />
        </div>
        <Suspense fallback={<div className="text-sm text-slate-500">Loading sign in...</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}

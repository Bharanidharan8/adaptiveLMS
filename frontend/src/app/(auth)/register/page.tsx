'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Code2,
  GraduationCap,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { getErrorMessage } from '@/lib/api';
import { ROLE_OPTIONS } from '@/lib/constants';
import { ThemeToggle } from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import type { UserRole } from '@/types';

const VALID_ROLES: UserRole[] = [
  'student',
  'intern',
  'educator',
  'ldm',
  'sme',
  'regional_manager',
];

const ROLE_HIGHLIGHTS = [
  { icon: Code2, title: 'Students', desc: 'Interactive coding labs, multi-language editor & hints.' },
  { icon: Users, title: 'Educators', desc: 'Cohort tracking, grading & escalation resolution.' },
  { icon: BookOpen, title: 'SMEs', desc: 'Course authoring & error diagnostic analytics.' },
  { icon: BarChart3, title: 'Managers', desc: 'Regional KPIs, completion trends & SLA oversight.' },
];

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get('role') as UserRole | null;
  const initialRole: UserRole =
    roleParam && VALID_ROLES.includes(roleParam) ? roleParam : 'student';

  const { register, getHomeRoute } = useAuth();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>(initialRole);
  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
    form?: string;
  }>({});
  const [submitting, setSubmitting] = useState(false);

  const selectedRoleInfo = ROLE_OPTIONS.find((r) => r.value === role);

  const validate = () => {
    const next: typeof errors = {};
    if (!name.trim()) next.name = 'Full name is required.';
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
    if (confirmPassword !== password) {
      next.confirmPassword = 'Passwords do not match.';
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
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        password,
        role,
      });
      toast.success('Account created!', `Welcome to Adaptive LMS, ${user.name}.`);
      router.replace(getHomeRoute(user.role));
    } catch (err) {
      setErrors({ form: getErrorMessage(err, 'Registration failed. Please try again.') });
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
          Create your account
        </h1>
        <p className="mt-2 text-sm text-slate-600 sm:text-[15px] dark:text-slate-400">
          Choose your role to unlock a tailored learning or management workspace.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            autoComplete="name"
            placeholder="Ada Lovelace"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
            required
          />

          <Input
            label="Email address"
            type="email"
            autoComplete="email"
            placeholder="ada@institution.edu"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={errors.email}
            required
          />

          <div className="space-y-1.5">
            <Select
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              options={ROLE_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label }))}
              required
            />
            {selectedRoleInfo && (
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {selectedRoleInfo.description}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="Min. 6 chars"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={errors.password}
              required
            />

            <Input
              label="Confirm Password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={errors.confirmPassword}
              required
            />
          </div>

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
            Create account
          </Button>
        </form>
      </div>

      <p className="text-center text-sm text-slate-600 dark:text-slate-400">
        Already have an account?{' '}
        <Link
          href="/login"
          className="font-semibold text-indigo-600 hover:text-indigo-700 dark:text-indigo-400 dark:hover:text-indigo-300"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#f8fafc] lg:grid-cols-12 dark:bg-slate-950">
      {/* Left Branded Visual Panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-violet-600 via-indigo-600 to-indigo-800 p-12 text-white lg:col-span-5 lg:flex xl:col-span-6">
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 -bottom-24 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />

        <Link href="/" className="relative flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-sm">
            <GraduationCap className="h-5 w-5 text-white" />
          </div>
          <span className="text-xl font-bold tracking-tight">Adaptive LMS</span>
        </Link>

        <div className="relative my-12 max-w-lg space-y-6">
          <h2 className="text-3xl leading-tight font-extrabold tracking-tight xl:text-4xl">
            One Adaptive Platform. Four Purpose-Built Portals.
          </h2>
          <p className="text-[15px] leading-relaxed text-indigo-100">
            Whether you&apos;re learning to code, mentoring cohorts, authoring diagnostics, or
            managing regions, your workspace adapts to your role.
          </p>

          <div className="grid grid-cols-1 gap-3.5 pt-2 sm:grid-cols-2">
            {ROLE_HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur-sm"
              >
                <Icon className="h-5 w-5 text-indigo-200" />
                <p className="mt-2.5 text-sm font-bold text-white">{title}</p>
                <p className="mt-1 text-xs leading-relaxed text-indigo-100">{desc}</p>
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
        <Suspense fallback={<div className="text-sm text-slate-500">Loading registration...</div>}>
          <RegisterForm />
        </Suspense>
      </div>
    </div>
  );
}

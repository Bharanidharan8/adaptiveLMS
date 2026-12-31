'use client';

import { Suspense, useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, ShieldX, WifiOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ROLE_DEFINITIONS, getRoleFromPath } from '@/lib/constants';
import { Sidebar } from '@/components/layout/Sidebar';
import { Navbar } from '@/components/layout/Navbar';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/Skeleton';

function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen bg-[#f8fafc] dark:bg-[#09090b]">
      <div className="hidden w-64 border-r border-slate-200 bg-white p-4 lg:block dark:border-zinc-900 dark:bg-[#09090b]">
        <Skeleton className="h-10 w-40" />
        <div className="mt-8 space-y-2.5">
          <Skeleton className="h-9 w-full rounded-full" />
          <Skeleton className="h-9 w-full rounded-full" />
          <Skeleton className="h-9 w-full rounded-full" />
          <Skeleton className="h-9 w-full rounded-full" />
        </div>
      </div>
      <div className="flex-1 p-6">
        <Skeleton className="h-12 w-64" />
        <div className="mt-6 grid grid-cols-1 gap-5 xl:grid-cols-12">
          <Skeleton className="h-[460px] rounded-3xl xl:col-span-8" />
          <Skeleton className="h-[460px] rounded-3xl xl:col-span-4" />
        </div>
      </div>
    </div>
  );
}

function DashboardShell({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, isLoading, backendOffline, getHomeRoute, refreshUser } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading) {
    return (
      <>
        <DashboardSkeleton />
        {/* Keep route segment mounted for Next.js instant navigation validation */}
        <div className="hidden" aria-hidden="true">
          {children}
        </div>
      </>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const requiredRole = getRoleFromPath(pathname);
  const isAuthorized =
    !requiredRole ||
    requiredRole === user.role ||
    (user.role === 'ldm' && pathname.startsWith('/dashboard/educator/batches'));

  return (
    <div className="flex min-h-screen overflow-x-hidden bg-[#f8fafc] dark:bg-[#09090b]">
      <Sidebar
        role={user.role}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar role={user.role} onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-7 lg:px-8">
          {backendOffline && (
            <div
              role="status"
              className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <div className="flex items-start gap-2.5 text-sm">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <div>
                  <span className="font-semibold">Backend server offline.</span> Showing cached
                  session. Start your FastAPI backend on{' '}
                  <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-xs dark:bg-amber-900/60">
                    http://127.0.0.1:8000
                  </code>{' '}
                  for live data.
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void refreshUser()}
                className="shrink-0 bg-white dark:bg-slate-900"
              >
                Reconnect
              </Button>
            </div>
          )}

          {!isAuthorized ? (
            <div className="mx-auto mt-12 max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
                <ShieldX className="h-7 w-7" />
              </div>
              <h1 className="mt-5 text-xl font-bold text-slate-900 dark:text-slate-100">
                Access Denied
              </h1>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                This workspace is restricted to{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-200">
                  {requiredRole ? ROLE_DEFINITIONS[requiredRole].label : 'another role'}
                </span>{' '}
                accounts. You are currently signed in as{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-200">
                  {ROLE_DEFINITIONS[user.role].label}
                </span>
                .
              </p>
              <div className="mt-6 flex justify-center">
                <Link href={getHomeRoute(user.role)}>
                  <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>
                    Return to my dashboard
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}

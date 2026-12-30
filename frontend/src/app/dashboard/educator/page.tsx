'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, TerminalSquare, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { GroupedRowList, type GroupedRowItem } from '@/components/domain/GroupedRowList';
import { DetailSummaryCard } from '@/components/domain/DetailSummaryCard';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import type { Batch, EscalationAlert, Submission } from '@/types';

const SEVERITY_DOT: Record<string, string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-400',
  low: 'bg-sky-400',
};

export default function EducatorOverviewPage() {
  const { user } = useAuth();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [alerts, setAlerts] = useState<EscalationAlert[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.batches.list(),
      api.alerts.list(),
      api.submissions.list(),
    ]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setBatches(results[0].status === 'fulfilled' ? results[0].value : []);
    setAlerts(results[1].status === 'fulfilled' ? results[1].value : []);
    setSubmissions(results[2].status === 'fulfilled' ? results[2].value : []);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const toAlertRow = (a: EscalationAlert): GroupedRowItem => ({
    id: String(a.id),
    code: `ALT-${a.id}`,
    title: `${a.student_name ?? `Student #${a.student_id}`} — ${a.reason}`,
    href: '/dashboard/educator/alerts',
    tagLabel: a.severity,
    tagDotClass: SEVERITY_DOT[a.severity] ?? 'bg-rose-500',
    dateLabel: formatDate(a.created_at),
  });

  const openAlerts = alerts.filter((a) => a.status === 'open').map(toAlertRow);
  const ackAlerts = alerts.filter((a) => a.status === 'acknowledged').map(toAlertRow);
  const resolvedAlerts = alerts.filter((a) => a.status === 'resolved').map(toAlertRow);

  const resolvedPct =
    alerts.length > 0 ? Math.round((resolvedAlerts.length / alerts.length) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-zinc-500">
            Educator
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-3xl dark:text-white">
            {user?.name || 'Operations'}
          </h1>
        </div>

        <Link
          href="/dashboard/educator/alerts"
          className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-900 shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-zinc-950"
        >
          <TerminalSquare className="h-3.5 w-3.5 text-[#7c5dfa]" />
          Manage Alerts
        </Link>
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Skeleton className="h-[520px] rounded-3xl xl:col-span-8" />
          <Skeleton className="h-[520px] rounded-3xl xl:col-span-4" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-8 dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
            <GroupedRowList
              title="Open Escalations"
              count={openAlerts.length}
              items={openAlerts.slice(0, 6)}
              addHref="/dashboard/educator/alerts"
              addLabel="Open queue"
              emptyText="No open escalation alerts right now."
            />
            <GroupedRowList
              title="Acknowledged"
              count={ackAlerts.length}
              items={ackAlerts.slice(0, 5)}
              addHref="/dashboard/educator/alerts"
              addLabel="View acknowledged"
              emptyText="No acknowledged alerts in progress."
            />
            <GroupedRowList
              title="Resolved"
              count={resolvedAlerts.length}
              items={resolvedAlerts.slice(0, 4)}
              addHref="/dashboard/educator/alerts"
              addLabel="View resolved"
              emptyText="Resolved alerts will appear here."
            />
          </div>

          <div className="space-y-5 xl:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Activity
                </h2>
                <Activity className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
              </div>

              {submissions.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-500">
                  No recent student submissions.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {submissions.slice(0, 3).map((sub) => (
                    <Link
                      key={sub.id}
                      href="/dashboard/educator/submissions"
                      className="block rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs transition-colors hover:border-indigo-300 dark:border-zinc-800 dark:bg-[#1c1c21] dark:hover:border-zinc-700"
                    >
                      <p className="font-bold text-slate-900 dark:text-zinc-100">
                        {sub.student_name ?? `Student #${sub.student_id}`}
                      </p>
                      <p className="mt-0.5 text-slate-600 dark:text-zinc-400">
                        Submitted {sub.lab_title ?? `Lab #${sub.lab_problem_id}`} ({sub.status})
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400 dark:text-zinc-500">
                        {formatRelativeTime(sub.submitted_at)}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <DetailSummaryCard
              icon={<Users className="h-5 w-5" />}
              title={batches[0]?.name ?? 'Cohort Operations'}
              subtitle="Live overview of active batches, pending reviews, and alert resolution."
              properties={[
                { label: 'Active Batches', value: batches.filter((b) => b.status === 'active').length },
                { label: 'Total Batches', value: batches.length },
                { label: 'Submissions', value: submissions.length },
                { label: 'Pending Reviews', value: submissions.filter((s) => s.status === 'pending').length },
              ]}
              progressStats={[
                { label: 'Alerts', value: `${alerts.length}`, dotColor: '#18181b' },
                { label: 'Open', value: `${openAlerts.length}`, dotColor: '#f59e0b' },
                { label: 'Resolved', value: `${resolvedPct}%`, dotColor: '#7c5dfa' },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

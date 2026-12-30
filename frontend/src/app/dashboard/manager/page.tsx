'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { BarChart3, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { GroupedRowList, type GroupedRowItem } from '@/components/domain/GroupedRowList';
import { DetailSummaryCard } from '@/components/domain/DetailSummaryCard';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatPercent, formatRelativeTime } from '@/lib/utils';
import type { Batch, EscalationAlert } from '@/types';

const STATUS_DOT: Record<string, string> = {
  active: 'bg-emerald-400',
  upcoming: 'bg-sky-400',
  completed: 'bg-violet-500',
  archived: 'bg-zinc-400',
};

export default function ManagerExecutivePage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [alerts, setAlerts] = useState<EscalationAlert[]>([]);
  const [regionFilter, setRegionFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([api.batches.list(), api.alerts.list()]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setBatches(results[0].status === 'fulfilled' ? results[0].value : []);
    setAlerts(results[1].status === 'fulfilled' ? results[1].value : []);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const regions = useMemo(
    () => Array.from(new Set(batches.map((b) => b.region).filter(Boolean))).sort(),
    [batches]
  );

  const filteredBatches = batches.filter(
    (b) => regionFilter === 'all' || b.region === regionFilter
  );

  const toBatchRow = (b: Batch): GroupedRowItem => ({
    id: String(b.id),
    code: `BAT-${b.id}`,
    title: b.name,
    href: '/dashboard/manager/batches',
    tagLabel: b.region || 'Global',
    tagDotClass: STATUS_DOT[b.status] ?? 'bg-emerald-400',
    meta: `${b.student_count ?? 0} students · ${formatPercent(b.avg_progress)}`,
  });

  const activeRows = filteredBatches.filter((b) => b.status === 'active').map(toBatchRow);
  const otherRows = filteredBatches.filter((b) => b.status !== 'active').map(toBatchRow);

  const totalStudents = filteredBatches.reduce((sum, b) => sum + (b.student_count ?? 0), 0);
  const avgCompletion =
    filteredBatches.length > 0
      ? Math.round(
          filteredBatches.reduce((sum, b) => sum + (b.avg_progress ?? 0), 0) /
            filteredBatches.length
        )
      : 0;
  const openHigh = alerts.filter((a) => a.severity === 'high' && a.status !== 'resolved').length;

  const chartData = filteredBatches.slice(0, 8).map((b) => ({
    label: b.name,
    value: Math.round(b.avg_progress ?? 0),
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-zinc-500">
            Regional
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-3xl dark:text-white">
            Executive View
          </h1>
        </div>

        <Link
          href="/dashboard/manager/batches"
          className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-900 shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-zinc-950"
        >
          <BarChart3 className="h-3.5 w-3.5 text-[#7c5dfa]" />
          Compare Batches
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
            {regions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {['all', ...regions].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRegionFilter(r)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                      regionFilter === r
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-400'
                    }`}
                  >
                    {r === 'all' ? 'All Regions' : r}
                  </button>
                ))}
              </div>
            )}

            <GroupedRowList
              title="Active Batches"
              count={activeRows.length}
              items={activeRows}
              addHref="/dashboard/manager/batches"
              addLabel="Full table"
              emptyText="No active batches in this region."
            />
            <GroupedRowList
              title="Upcoming & Completed"
              count={otherRows.length}
              items={otherRows}
              addHref="/dashboard/manager/batches"
              addLabel="View all"
              emptyText="No upcoming or completed batches."
            />
          </div>

          <div className="space-y-5 xl:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  SLA Feed
                </h2>
                <ShieldAlert className="h-4 w-4 text-rose-500" />
              </div>

              {alerts.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-500">
                  No escalations reported.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {alerts.slice(0, 3).map((a) => (
                    <Link
                      key={a.id}
                      href="/dashboard/manager/escalations"
                      className="block rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs transition-colors hover:border-rose-400/50 dark:border-zinc-800 dark:bg-[#1c1c21]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-rose-500 uppercase">{a.severity}</span>
                        <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                          {formatRelativeTime(a.created_at)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-slate-600 dark:text-zinc-300">
                        {a.reason}
                      </p>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <DetailSummaryCard
              icon={<BarChart3 className="h-5 w-5" />}
              title="Regional KPI Summary"
              subtitle="Live enrollment, completion rate, and escalation SLA snapshot."
              properties={[
                { label: 'Active Batches', value: activeRows.length },
                { label: 'Total Students', value: totalStudents },
                { label: 'Regions', value: regions.length },
                { label: 'High-Sev Open', value: openHigh },
              ]}
              progressStats={[
                { label: 'Batches', value: `${filteredBatches.length}`, dotColor: '#18181b' },
                { label: 'Alerts', value: `${openHigh}`, dotColor: '#f59e0b' },
                { label: 'Avg Done', value: `${avgCompletion}%`, dotColor: '#7c5dfa' },
              ]}
              chartData={chartData}
            />
          </div>
        </div>
      )}
    </div>
  );
}

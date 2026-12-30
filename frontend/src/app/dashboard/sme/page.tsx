'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Activity, BookOpen, Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { GroupedRowList, type GroupedRowItem } from '@/components/domain/GroupedRowList';
import { DetailSummaryCard } from '@/components/domain/DetailSummaryCard';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatRelativeTime } from '@/lib/utils';
import type { Course, DiagnosticsAnalytics, ErrorDiagnosticEvent, LabProblem } from '@/types';

const DIFFICULTY_DOT: Record<string, string> = {
  easy: 'bg-emerald-400',
  medium: 'bg-amber-400',
  hard: 'bg-rose-500',
};

export default function SmeOverviewPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [labs, setLabs] = useState<LabProblem[]>([]);
  const [analytics, setAnalytics] = useState<DiagnosticsAnalytics | null>(null);
  const [events, setEvents] = useState<ErrorDiagnosticEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.courses.list(),
      api.labs.list(),
      api.diagnostics.analytics(),
      api.diagnostics.list(),
    ]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setCourses(results[0].status === 'fulfilled' ? results[0].value : []);
    setLabs(results[1].status === 'fulfilled' ? results[1].value : []);
    setAnalytics(results[2].status === 'fulfilled' ? results[2].value : null);
    setEvents(results[3].status === 'fulfilled' ? results[3].value : []);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const courseRows: GroupedRowItem[] = courses.map((c) => ({
    id: String(c.id),
    code: `CRS-${c.id}`,
    title: c.title,
    href: '/dashboard/sme/courses',
    tagLabel: c.is_published ? 'Published' : 'Draft',
    tagDotClass: c.is_published ? 'bg-emerald-400' : 'bg-zinc-400',
    meta: `${c.lab_count ?? 0} labs`,
  }));

  const labRows: GroupedRowItem[] = labs.slice(0, 6).map((l) => ({
    id: String(l.id),
    code: `LAB-${l.id}`,
    title: l.title,
    href: '/dashboard/sme/labs',
    tagLabel: l.difficulty,
    tagDotClass: DIFFICULTY_DOT[l.difficulty] ?? 'bg-violet-500',
    dateLabel: `${Array.isArray(l.adaptive_hints) ? l.adaptive_hints.length : 0} hints`,
  }));

  const totalHints = labs.reduce(
    (sum, lab) => sum + (Array.isArray(lab.adaptive_hints) ? lab.adaptive_hints.length : 0),
    0
  );
  const chartData = (analytics?.over_time ?? []).map((d) => ({
    label: d.date,
    value: d.count,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-zinc-500">
            SME
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-3xl dark:text-white">
            Content Studio
          </h1>
        </div>

        <Link
          href="/dashboard/sme/labs"
          className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-900 shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-zinc-950"
        >
          <Plus className="h-3.5 w-3.5 text-[#7c5dfa]" />
          New Lab Problem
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
              title="Courses"
              count={courses.length}
              items={courseRows.slice(0, 5)}
              addHref="/dashboard/sme/courses"
              addLabel="Manage courses"
              emptyText="No courses authored yet."
            />
            <GroupedRowList
              title="Lab Bank"
              count={labs.length}
              items={labRows}
              addHref="/dashboard/sme/labs"
              addLabel="Manage labs"
              emptyText="No lab problems authored yet."
            />
          </div>

          <div className="space-y-5 xl:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Error Patterns
                </h2>
                <Activity className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
              </div>

              {events.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-500">
                  No diagnostic error events captured yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {events.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-[#1c1c21]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#8b5cf6]">{ev.error_type}</span>
                        <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                          {formatRelativeTime(ev.detected_at)}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-slate-600 dark:text-zinc-300">
                        {ev.error_message}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DetailSummaryCard
              icon={<BookOpen className="h-5 w-5" />}
              title="Curriculum Health"
              subtitle="Content volume, adaptive hint coverage, and diagnostic event trend."
              properties={[
                { label: 'Courses', value: courses.length },
                { label: 'Published', value: courses.filter((c) => c.is_published).length },
                { label: 'Lab Problems', value: labs.length },
                { label: 'Adaptive Hints', value: totalHints },
              ]}
              progressStats={[
                { label: 'Events', value: `${analytics?.total_events ?? events.length}`, dotColor: '#18181b' },
                { label: 'Labs', value: `${labs.length}`, dotColor: '#f59e0b' },
                { label: 'Hints', value: `${totalHints}`, dotColor: '#7c5dfa' },
              ]}
              chartData={chartData}
            />
          </div>
        </div>
      )}
    </div>
  );
}

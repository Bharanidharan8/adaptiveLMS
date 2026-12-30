'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  BookOpen,
  Code2,
  SlidersHorizontal,
  TerminalSquare,
} from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { GroupedRowList, type GroupedRowItem } from '@/components/domain/GroupedRowList';
import { DetailSummaryCard } from '@/components/domain/DetailSummaryCard';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate, formatRelativeTime } from '@/lib/utils';
import type {
  Batch,
  Course,
  ErrorDiagnosticEvent,
  LabProblem,
  Submission,
} from '@/types';

const DIFFICULTY_DOT: Record<string, string> = {
  easy: 'bg-emerald-400',
  medium: 'bg-amber-400',
  hard: 'bg-rose-500',
};

export default function StudentOverviewPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [labs, setLabs] = useState<LabProblem[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [diagnostics, setDiagnostics] = useState<ErrorDiagnosticEvent[]>([]);
  const [difficultyFilter, setDifficultyFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.courses.list({ is_published: true }),
      api.batches.list(),
      api.labs.list(),
      api.submissions.list(user ? { student_id: user.id } : undefined),
      api.diagnostics.list(user ? { student_id: user.id } : undefined),
    ]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setCourses(results[0].status === 'fulfilled' ? results[0].value : []);
    setBatches(results[1].status === 'fulfilled' ? results[1].value : []);
    setLabs(results[2].status === 'fulfilled' ? results[2].value : []);
    setSubmissions(results[3].status === 'fulfilled' ? results[3].value : []);
    setDiagnostics(results[4].status === 'fulfilled' ? results[4].value : []);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const statusByLab = useMemo(() => {
    const map = new Map<string, Submission['status']>();
    for (const sub of submissions) {
      const key = String(sub.lab_problem_id);
      if (!map.has(key) || sub.status === 'passed') {
        map.set(key, sub.status);
      }
    }
    return map;
  }, [submissions]);

  const filteredLabs = useMemo(
    () =>
      labs.filter((lab) => difficultyFilter === 'all' || lab.difficulty === difficultyFilter),
    [labs, difficultyFilter]
  );

  const toRow = (lab: LabProblem): GroupedRowItem => ({
    id: String(lab.id),
    code: `LAB-${lab.id}`,
    title: lab.title,
    href: `/dashboard/student/labs/${lab.id}`,
    tagLabel: lab.topic_tag || lab.difficulty,
    tagDotClass: DIFFICULTY_DOT[lab.difficulty] ?? 'bg-violet-500',
    dateLabel: `${Array.isArray(lab.adaptive_hints) ? lab.adaptive_hints.length : 0} hints`,
  });

  const retryLabs = filteredLabs.filter((l) => statusByLab.get(String(l.id)) === 'failed').map(toRow);
  const unattemptedLabs = filteredLabs.filter((l) => !statusByLab.has(String(l.id))).map(toRow);
  const passedLabs = filteredLabs.filter((l) => statusByLab.get(String(l.id)) === 'passed').map(toRow);

  const totalLabs = labs.length;
  const passedCount = labs.filter((l) => statusByLab.get(String(l.id)) === 'passed').length;
  const activeCount = labs.filter((l) => statusByLab.get(String(l.id)) === 'failed').length;
  const masteryPct = totalLabs > 0 ? Math.round((passedCount / totalLabs) * 100) : 0;

  const progressTrend = useMemo(() => {
    if (submissions.length === 0) {
      return [
        { label: 'Start', value: 0 },
        { label: 'Now', value: masteryPct },
      ];
    }
    const ordered = [...submissions].reverse().slice(-8);
    return ordered.map((s, idx) => ({
      label: `#${idx + 1}`,
      value: s.status === 'passed' ? 100 : s.score ?? 25,
    }));
  }, [submissions, masteryPct]);

  return (
    <div className="space-y-5">
      {/* Mixed-weight Reference Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-zinc-500">
            Student
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-3xl dark:text-white">
            {user?.name || 'Dashboard'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/dashboard/editor"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-900 shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-zinc-950"
          >
            <TerminalSquare className="h-3.5 w-3.5 text-[#7c5dfa]" />
            Open Editor
          </Link>
        </div>
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Skeleton className="h-[520px] rounded-3xl xl:col-span-8" />
          <Skeleton className="h-[520px] rounded-3xl xl:col-span-4" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Center Workspace Panel */}
          <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-8 dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
            {/* Filter Pill Bar */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-zinc-700 dark:bg-[#1c1c21] dark:text-zinc-200">
                <Code2 className="h-3.5 w-3.5 text-[#8b5cf6]" />
                Labs
              </span>
              {(['all', 'easy', 'medium', 'hard'] as const).map((diff) => {
                const active = difficultyFilter === diff;
                return (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => setDifficultyFilter(diff)}
                    className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                      active
                        ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {diff === 'all' ? (
                      <span className="inline-flex items-center gap-1">
                        <SlidersHorizontal className="h-3 w-3" /> All
                      </span>
                    ) : (
                      diff
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-6">
              <GroupedRowList
                title="Needs Retry"
                count={retryLabs.length}
                items={retryLabs}
                addHref="/dashboard/student/labs"
                addLabel="Browse labs"
                emptyText="No failed labs waiting for retry. Keep it up!"
              />
              <GroupedRowList
                title="Next Up"
                count={unattemptedLabs.length}
                items={unattemptedLabs.slice(0, 6)}
                addHref="/dashboard/student/labs"
                addLabel="View all labs"
                emptyText="No unattempted lab problems right now."
              />
              <GroupedRowList
                title="Passed"
                count={passedLabs.length}
                items={passedLabs.slice(0, 5)}
                addHref="/dashboard/student/submissions"
                addLabel="View submissions"
                emptyText="Solve your first lab problem to see it here."
              />
            </div>
          </div>

          {/* Right Utility Rail */}
          <div className="space-y-5 xl:col-span-4">
            {/* Activity / Adaptive Diagnostics Feed */}
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Diagnostics
                </h2>
                <Activity className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
              </div>

              {diagnostics.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center text-xs text-slate-500 dark:border-zinc-800 dark:text-zinc-500">
                  No recent error diagnostics captured.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {diagnostics.slice(0, 3).map((ev) => (
                    <div
                      key={ev.id}
                      className="rounded-2xl border border-slate-200/80 bg-slate-50 p-3.5 text-xs dark:border-zinc-800 dark:bg-[#1c1c21]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-amber-600 dark:text-amber-400">
                          {ev.error_type}
                        </span>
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

            {/* High-Contrast Floating Summary Card */}
            <DetailSummaryCard
              icon={<BookOpen className="h-5 w-5" />}
              title={courses[0]?.title ?? 'Adaptive Learning Track'}
              subtitle={
                courses[0]?.description ||
                'Track your lab mastery, enrolled batches, and submission trend.'
              }
              properties={[
                { label: 'Courses', value: courses.length },
                { label: 'Active Batches', value: batches.filter((b) => b.status === 'active').length },
                { label: 'Submissions', value: submissions.length },
                {
                  label: 'Latest Activity',
                  value: submissions[0] ? formatDate(submissions[0].submitted_at) : '—',
                },
              ]}
              progressStats={[
                { label: 'Scope', value: `${totalLabs}`, dotColor: '#18181b' },
                { label: 'Retry', value: `${activeCount}`, dotColor: '#f59e0b' },
                { label: 'Passed', value: `${masteryPct}%`, dotColor: '#7c5dfa' },
              ]}
              chartData={progressTrend}
            />
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { GraduationCap, TerminalSquare, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { GroupedRowList, type GroupedRowItem } from '@/components/domain/GroupedRowList';
import { DetailSummaryCard } from '@/components/domain/DetailSummaryCard';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import type { Course } from '@/types';

export default function InternDashboardPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.courses.list({ is_published: true });
      setCourses(data);
    } catch (err) {
      setError(err);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const courseRows: GroupedRowItem[] = courses.map((c) => ({
    id: String(c.id),
    code: `TRN-${c.id}`,
    title: c.title,
    tagLabel: c.difficulty,
    tagDotClass: 'bg-violet-500',
    meta: `${c.lab_count ?? 0} labs · SME Allotted`,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-zinc-500">
            Intern Trainer
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-3xl dark:text-white">
            {user?.name || 'In-Office Track'}
          </h1>
        </div>

        <Link
          href="/dashboard/editor"
          className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-zinc-900 shadow-sm transition-transform hover:scale-[1.02] dark:bg-white dark:text-zinc-950"
        >
          <TerminalSquare className="h-3.5 w-3.5 text-[#7c5dfa]" />
          Open Code Editor
        </Link>
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <Skeleton className="h-[460px] rounded-3xl xl:col-span-8" />
          <Skeleton className="h-[460px] rounded-3xl xl:col-span-4" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-6 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6 xl:col-span-8 dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
            <div className="rounded-2xl border border-violet-200/70 bg-violet-50/70 p-4 text-sm text-violet-950 dark:border-violet-800/60 dark:bg-violet-950/30 dark:text-violet-100">
              <p className="font-bold">Intern-to-Educator Lifecycle</p>
              <p className="mt-1 text-sm text-violet-800/90 dark:text-violet-200/90">
                Complete your SME-allotted training courses under Senior Office Trainer guidance.
                When promoted to <strong>Educator (Deployed)</strong>, all your allotted courses
                and progress remain preserved in your educator portal.
              </p>
            </div>

            <GroupedRowList
              title="SME-Allotted Training Courses"
              count={courseRows.length}
              items={courseRows}
              emptyText="No courses allotted by your SME yet."
            />
          </div>

          <div className="space-y-5 xl:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Senior Office Trainer
                </h2>
                <Users className="h-4 w-4 text-violet-400" />
              </div>
              <p className="text-sm text-slate-600 dark:text-zinc-400">
                In-office collaboration mode is active. Your Senior Office Trainer and SME have
                visibility into your training course progress prior to campus deployment.
              </p>
            </div>

            <DetailSummaryCard
              icon={<GraduationCap className="h-5 w-5" />}
              title="Deployment Readiness"
              subtitle="Status: In-Office Trainee (Not Yet Deployed)"
              properties={[
                { label: 'Current Role', value: 'Intern Trainer' },
                { label: 'Allotted Courses', value: courses.length },
                { label: 'Next Milestone', value: 'Promote to Educator' },
                { label: 'History Preserved', value: 'Yes (100%)' },
              ]}
              progressStats={[
                { label: 'Courses', value: `${courses.length}`, dotColor: '#18181b' },
                { label: 'Stage', value: 'In-Office', dotColor: '#f59e0b' },
                { label: 'Target', value: 'Educator', dotColor: '#7c5dfa' },
              ]}
            />
          </div>
        </div>
      )}
    </div>
  );
}

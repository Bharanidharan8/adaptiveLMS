'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Code2, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { DifficultyBadge, SubmissionStatusBadge } from '@/components/domain/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { CardListSkeleton } from '@/components/ui/Skeleton';
import type { Course, LabProblem, Submission } from '@/types';

export default function StudentCoursesPage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [labs, setLabs] = useState<LabProblem[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.courses.list({ is_published: true }),
      api.labs.list(),
      api.submissions.list(user ? { student_id: user.id } : undefined),
    ]);

    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;
    setCourses(results[0].status === 'fulfilled' ? results[0].value : []);
    setLabs(results[1].status === 'fulfilled' ? results[1].value : []);
    setSubmissions(results[2].status === 'fulfilled' ? results[2].value : []);

    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const latestStatusByLab = new Map<string, Submission['status']>();
  for (const sub of submissions) {
    const key = String(sub.lab_problem_id);
    if (!latestStatusByLab.has(key) || sub.status === 'passed') {
      latestStatusByLab.set(key, sub.status);
    }
  }

  const filteredCourses = courses.filter((c) => {
    const matchesSearch =
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase());
    const matchesDifficulty = !difficulty || c.difficulty === difficulty;
    return matchesSearch && matchesDifficulty;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="My Courses & Modules"
        description="Explore published courses and jump directly into each module's coding labs."
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search courses..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="sm:w-48">
          <Select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            placeholder="All difficulties"
            options={[
              { value: 'easy', label: 'Easy' },
              { value: 'medium', label: 'Medium' },
              { value: 'hard', label: 'Hard' },
            ]}
          />
        </div>
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      {loading ? (
        <CardListSkeleton count={4} />
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-6 w-6" />}
          title="No courses found"
          description={
            courses.length === 0
              ? 'Published courses from your SME team will appear here.'
              : 'No courses match your current search or difficulty filter.'
          }
        />
      ) : (
        <div className="space-y-5">
          {filteredCourses.map((course) => {
            const courseLabs = labs.filter((l) => String(l.course_id) === String(course.id));
            const passedCount = courseLabs.filter(
              (l) => latestStatusByLab.get(String(l.id)) === 'passed'
            ).length;
            const progress =
              course.progress_percent ??
              (courseLabs.length > 0 ? Math.round((passedCount / courseLabs.length) * 100) : 0);

            return (
              <Card key={course.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <CardTitle className="text-lg">{course.title}</CardTitle>
                        <DifficultyBadge difficulty={course.difficulty} />
                      </div>
                      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {course.description || 'Adaptive curriculum with diagnostic coding labs.'}
                      </p>
                    </div>
                    <div className="min-w-[160px] text-right">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {passedCount} / {courseLabs.length} labs passed ({progress}%)
                      </p>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className="h-full rounded-full bg-indigo-600 transition-all dark:bg-indigo-500"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {courseLabs.length === 0 ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No lab modules attached to this course yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                      {courseLabs.map((lab) => {
                        const status =
                          latestStatusByLab.get(String(lab.id)) ?? lab.latest_status ?? 'unattempted';
                        return (
                          <Link
                            key={lab.id}
                            href={`/dashboard/student/labs/${lab.id}`}
                            className="group flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3.5 py-3 transition-colors hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-slate-800 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/20"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <Code2 className="h-4 w-4 shrink-0 text-indigo-500" />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                  {lab.title}
                                </p>
                                <p className="text-xs text-slate-500 capitalize dark:text-slate-400">
                                  {lab.difficulty}
                                  {lab.topic_tag ? ` · ${lab.topic_tag}` : ''}
                                </p>
                              </div>
                            </div>
                            <div className="flex shrink-0 items-center gap-2">
                              <SubmissionStatusBadge status={status} />
                              <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

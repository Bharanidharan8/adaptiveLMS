'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Code2, Lightbulb, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { DifficultyBadge, SubmissionStatusBadge } from '@/components/domain/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { TableSkeleton } from '@/components/ui/Skeleton';
import type { Course, LabProblem, Submission, SubmissionStatus } from '@/types';

export default function StudentLabsPage() {
  const { user } = useAuth();
  const [labs, setLabs] = useState<LabProblem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.labs.list(),
      api.courses.list(),
      api.submissions.list(user ? { student_id: user.id } : undefined),
    ]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setLabs(results[0].status === 'fulfilled' ? results[0].value : []);
    setCourses(results[1].status === 'fulfilled' ? results[1].value : []);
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

  const courseMap = new Map(courses.map((c) => [String(c.id), c.title]));
  const statusMap = new Map<string, SubmissionStatus>();
  for (const sub of submissions) {
    const key = String(sub.lab_problem_id);
    if (!statusMap.has(key) || sub.status === 'passed') {
      statusMap.set(key, sub.status);
    }
  }

  const enrichedLabs = labs.map((lab) => ({
    ...lab,
    courseLabel: lab.course_title ?? courseMap.get(String(lab.course_id)) ?? `Course #${lab.course_id}`,
    resolvedStatus: (statusMap.get(String(lab.id)) ?? lab.latest_status ?? 'unattempted') as
      | SubmissionStatus
      | 'unattempted',
  }));

  const filtered = enrichedLabs.filter((lab) => {
    const matchesSearch =
      !search.trim() ||
      lab.title.toLowerCase().includes(search.toLowerCase()) ||
      lab.description.toLowerCase().includes(search.toLowerCase());
    const matchesDifficulty = !difficulty || lab.difficulty === difficulty;
    const matchesStatus = !statusFilter || lab.resolvedStatus === statusFilter;
    const matchesCourse = !courseFilter || String(lab.course_id) === courseFilter;
    return matchesSearch && matchesDifficulty && matchesStatus && matchesCourse;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lab Problems"
        description="Practice coding problems with progressive adaptive hints and automated error diagnostics."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search labs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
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
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          placeholder="All statuses"
          options={[
            { value: 'passed', label: 'Passed' },
            { value: 'failed', label: 'Failed' },
            { value: 'pending', label: 'Pending' },
            { value: 'unattempted', label: 'Unattempted' },
          ]}
        />
        <Select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          placeholder="All courses"
          options={courses.map((c) => ({ value: String(c.id), label: c.title }))}
        />
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Code2 className="h-6 w-6" />}
              title="No lab problems found"
              description={
                labs.length === 0
                  ? 'No coding labs have been published yet.'
                  : 'Try adjusting your search or filter selections.'
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Problem</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Hints</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((lab) => (
                <TableRow key={lab.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{lab.title}</p>
                    <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                      {lab.description}
                    </p>
                  </TableCell>
                  <TableCell className="text-sm">{lab.courseLabel}</TableCell>
                  <TableCell>
                    <DifficultyBadge difficulty={lab.difficulty} />
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-600 dark:text-slate-400">
                      <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                      {Array.isArray(lab.adaptive_hints) ? lab.adaptive_hints.length : 0}
                    </span>
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={lab.resolvedStatus} />
                  </TableCell>
                  <TableCell className="text-right">
                    <Link href={`/dashboard/student/labs/${lab.id}`}>
                      <Button size="sm" variant="outline" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        Solve
                      </Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Code2, Eye, FileCheck2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { SubmissionStatusBadge } from '@/components/domain/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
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
import { formatDateTime } from '@/lib/utils';
import type { Submission } from '@/types';

export default function StudentSubmissionsPage() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Submission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const userId = user?.id;

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.submissions.list({
        student_id: userId,
        status: statusFilter || undefined,
      });
      setSubmissions(data);
    } catch (err) {
      setError(err);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  }, [userId, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSubmissions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSubmissions]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Submission History"
        description="Review your past lab attempts, scores, and evaluator feedback."
        actions={
          <div className="w-44">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="All statuses"
              options={[
                { value: 'passed', label: 'Passed' },
                { value: 'failed', label: 'Failed' },
                { value: 'pending', label: 'Pending' },
              ]}
            />
          </div>
        }
      />

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadSubmissions()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={5} />
        ) : submissions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileCheck2 className="h-6 w-6" />}
              title="No submissions yet"
              description="Submit a solution inside any coding lab to track your history here."
              action={
                <Link href="/dashboard/student/labs">
                  <Button leftIcon={<Code2 className="h-4 w-4" />}>Go to Labs</Button>
                </Link>
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Lab Problem</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Details</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((sub) => (
                <TableRow key={sub.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{sub.id}</TableCell>
                  <TableCell>
                    <Link
                      href={`/dashboard/student/labs/${sub.lab_problem_id}`}
                      className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      {sub.lab_title ?? `Lab #${sub.lab_problem_id}`}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={sub.status} />
                  </TableCell>
                  <TableCell className="font-medium">
                    {sub.score !== null && sub.score !== undefined ? `${sub.score} / 100` : '—'}
                  </TableCell>
                  <TableCell className="text-xs text-slate-500 dark:text-slate-400">
                    {formatDateTime(sub.submitted_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Eye className="h-3.5 w-3.5" />}
                      onClick={() => setSelected(sub)}
                    >
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={
          selected
            ? `Submission #${selected.id} — ${selected.lab_title ?? `Lab #${selected.lab_problem_id}`}`
            : ''
        }
        size="lg"
        footer={
          selected && (
            <Link href={`/dashboard/student/labs/${selected.lab_problem_id}`}>
              <Button>Open in Workspace</Button>
            </Link>
          )
        }
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <SubmissionStatusBadge status={selected.status} />
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Score: {selected.score ?? '—'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Submitted: {formatDateTime(selected.submitted_at)}
              </span>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Feedback
              </p>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm whitespace-pre-wrap text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                {selected.feedback || 'No feedback recorded for this submission.'}
              </div>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Submitted Code
              </p>
              <pre className="max-h-72 overflow-auto rounded-lg bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
                {selected.code}
              </pre>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

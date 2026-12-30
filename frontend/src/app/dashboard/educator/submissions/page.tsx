'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, FileCheck2 } from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { SubmissionStatusBadge } from '@/components/domain/StatusBadge';
import { CodeWorkspace } from '@/components/domain/CodeWorkspace';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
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
import type { Submission, SubmissionStatus } from '@/types';

export default function EducatorSubmissionsPage() {
  const toast = useToast();
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [selected, setSelected] = useState<Submission | null>(null);
  const [gradeStatus, setGradeStatus] = useState<SubmissionStatus>('passed');
  const [score, setScore] = useState('');
  const [feedback, setFeedback] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.submissions.list({ status: statusFilter || undefined });
      setSubmissions(data);
    } catch (err) {
      setError(err);
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadSubmissions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadSubmissions]);

  const openReview = (sub: Submission) => {
    setSelected(sub);
    setGradeStatus(sub.status);
    setScore(sub.score !== null && sub.score !== undefined ? String(sub.score) : '');
    setFeedback(sub.feedback ?? '');
    setFormError(null);
  };

  const handleSaveGrade = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    const numericScore = score.trim() === '' ? null : Number(score);
    if (numericScore !== null && (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100)) {
      setFormError('Score must be a number between 0 and 100.');
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      const updated = await api.submissions.update(selected.id, {
        status: gradeStatus,
        score: numericScore,
        feedback: feedback.trim() || null,
      });
      setSubmissions((prev) =>
        prev.map((item) => (String(item.id) === String(updated.id) ? updated : item))
      );
      toast.success('Submission graded', `Updated submission #${selected.id}.`);
      setSelected(null);
    } catch (err) {
      setFormError(getErrorMessage(err, 'Failed to update submission grade.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Review & Grade Submissions"
        description="Inspect student code, assign scores, and leave actionable feedback."
        actions={
          <div className="w-44">
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              placeholder="All statuses"
              options={[
                { value: 'pending', label: 'Pending' },
                { value: 'passed', label: 'Passed' },
                { value: 'failed', label: 'Failed' },
              ]}
            />
          </div>
        }
      />

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadSubmissions()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : submissions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<FileCheck2 className="h-6 w-6" />}
              title="No submissions to review"
              description="Student lab submissions matching your filter will appear here."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Lab Problem</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {submissions.map((sub) => (
                <TableRow key={sub.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{sub.id}</TableCell>
                  <TableCell>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {sub.student_name ?? `Student #${sub.student_id}`}
                    </p>
                  </TableCell>
                  <TableCell>{sub.lab_title ?? `Lab #${sub.lab_problem_id}`}</TableCell>
                  <TableCell>
                    <SubmissionStatusBadge status={sub.status} />
                  </TableCell>
                  <TableCell className="font-medium">
                    {sub.score !== null && sub.score !== undefined ? `${sub.score} / 100` : '—'}
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
                    {formatDateTime(sub.submitted_at)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" onClick={() => openReview(sub)}>
                      Review &amp; Grade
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
        title={selected ? `Grade Submission #${selected.id}` : ''}
        description={
          selected
            ? `${selected.student_name ?? `Student #${selected.student_id}`} · ${selected.lab_title ?? `Lab #${selected.lab_problem_id}`}`
            : undefined
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="grade-submission-form"
              isLoading={saving}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Save Grade
            </Button>
          </>
        }
      >
        {selected && (
          <form id="grade-submission-form" onSubmit={handleSaveGrade} className="space-y-4">
            <CodeWorkspace
              readOnly
              code={selected.code}
              language="python"
              label={`Submitted Code — ${selected.student_name ?? `Student #${selected.student_id}`}`}
              minHeightClass="min-h-[220px]"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Select
                label="Status"
                value={gradeStatus}
                onChange={(e) => setGradeStatus(e.target.value as SubmissionStatus)}
                options={[
                  { value: 'passed', label: 'Passed' },
                  { value: 'failed', label: 'Failed' },
                  { value: 'pending', label: 'Pending' },
                ]}
              />
              <Input
                label="Score (0–100)"
                type="number"
                min={0}
                max={100}
                placeholder="e.g., 92"
                value={score}
                onChange={(e) => setScore(e.target.value)}
              />
            </div>
            <Textarea
              label="Educator Feedback"
              placeholder="Highlight what worked well and what to improve..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              rows={4}
            />
            {formError && (
              <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
                {formError}
              </p>
            )}
          </form>
        )}
      </Modal>
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Plus, UserPlus, Users } from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { BatchStatusBadge } from '@/components/domain/StatusBadge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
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
import { CardListSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import type { Batch, BatchStatus, BatchStudent, Course } from '@/types';

export default function EducatorBatchesPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [batches, setBatches] = useState<Batch[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [students, setStudents] = useState<BatchStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [studentsError, setStudentsError] = useState<unknown>(null);

  // Create Batch Modal
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [courseId, setCourseId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [status, setStatus] = useState<BatchStatus>('active');
  const [savingBatch, setSavingBatch] = useState(false);
  const [batchFormError, setBatchFormError] = useState<string | null>(null);

  // Enroll Student Modal
  const [enrollOpen, setEnrollOpen] = useState(false);
  const [studentIdentifier, setStudentIdentifier] = useState('');
  const [enrolling, setEnrolling] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);

  const loadBatchStudents = useCallback(async (batch: Batch) => {
    setSelectedBatch(batch);
    setLoadingStudents(true);
    setStudentsError(null);
    try {
      const data = await api.batches.listStudents(batch.id);
      setStudents(data);
    } catch (err) {
      setStudentsError(err);
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([api.batches.list(), api.courses.list()]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    const batchList = results[0].status === 'fulfilled' ? results[0].value : [];
    const courseList = results[1].status === 'fulfilled' ? results[1].value : [];
    setBatches(batchList);
    setCourses(courseList);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);

    if (batchList.length > 0) {
      void loadBatchStudents(batchList[0]);
    }
  }, [loadBatchStudents]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleCreateBatch = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !region.trim()) {
      setBatchFormError('Batch name and region are required.');
      return;
    }
    setBatchFormError(null);
    setSavingBatch(true);
    try {
      const numericCourseId = courseId ? Number(courseId) : null;
      const created = await api.batches.create({
        name: name.trim(),
        region: region.trim(),
        educator_id: user?.id ?? null,
        course_id: courseId ? (Number.isNaN(numericCourseId) ? courseId : numericCourseId) : null,
        start_date: startDate || new Date().toISOString().slice(0, 10),
        end_date: endDate || new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
        status,
      });
      setBatches((prev) => [created, ...prev]);
      toast.success('Batch created', `"${created.name}" is ready for enrollments.`);
      setCreateOpen(false);
      setName('');
      setRegion('');
      setCourseId('');
      setStartDate('');
      setEndDate('');
      void loadBatchStudents(created);
    } catch (err) {
      setBatchFormError(getErrorMessage(err, 'Failed to create batch.'));
    } finally {
      setSavingBatch(false);
    }
  };

  const handleEnrollStudent = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedBatch || !studentIdentifier.trim()) {
      setEnrollError('Enter a student email or numeric ID.');
      return;
    }
    setEnrollError(null);
    setEnrolling(true);
    try {
      const raw = studentIdentifier.trim();
      const payload = raw.includes('@')
        ? { student_email: raw }
        : { student_id: Number.isNaN(Number(raw)) ? raw : Number(raw) };
      const enrolled = await api.batches.enrollStudent(selectedBatch.id, payload);
      setStudents((prev) => [enrolled, ...prev]);
      toast.success('Student enrolled', `Added to "${selectedBatch.name}".`);
      setStudentIdentifier('');
      setEnrollOpen(false);
    } catch (err) {
      setEnrollError(getErrorMessage(err, 'Failed to enroll student.'));
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batches & Student Matrix"
        description="Create cohort batches, enroll students, and monitor batch-level completion progress."
        actions={
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
            Create Batch
          </Button>
        }
      />

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      {loading ? (
        <CardListSkeleton count={3} />
      ) : batches.length === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No batches created yet"
          description="Create your first cohort batch to enroll students and track adaptive progress."
          action={
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={() => setCreateOpen(true)}>
              Create Batch
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Batch selector list */}
          <div className="space-y-3 lg:col-span-4">
            {batches.map((batch) => {
              const active = selectedBatch && String(selectedBatch.id) === String(batch.id);
              return (
                <button
                  key={batch.id}
                  type="button"
                  onClick={() => void loadBatchStudents(batch)}
                  className={`w-full cursor-pointer rounded-xl border p-4 text-left transition-all ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/50 ring-1 ring-indigo-500 dark:border-indigo-400 dark:bg-indigo-950/30'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {batch.name}
                    </p>
                    <BatchStatusBadge status={batch.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {batch.region || 'Global'} &middot; {formatDate(batch.start_date)} –{' '}
                    {formatDate(batch.end_date)}
                  </p>
                  {typeof batch.student_count === 'number' && (
                    <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                      {batch.student_count} students enrolled
                    </p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Batch Students Matrix */}
          <Card className="overflow-hidden lg:col-span-8">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle>
                  {selectedBatch ? `${selectedBatch.name} — Students Matrix` : 'Select a batch'}
                </CardTitle>
                {selectedBatch && (
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Region: {selectedBatch.region || 'Global'}
                    {selectedBatch.course_title ? ` · Course: ${selectedBatch.course_title}` : ''}
                  </p>
                )}
              </div>
              {selectedBatch && (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<UserPlus className="h-4 w-4" />}
                  onClick={() => setEnrollOpen(true)}
                >
                  Enroll Student
                </Button>
              )}
            </CardHeader>

            {studentsError !== null && (
              <div className="p-4">
                <ErrorBanner
                  error={studentsError}
                  onRetry={() => selectedBatch && void loadBatchStudents(selectedBatch)}
                />
              </div>
            )}

            {loadingStudents ? (
              <TableSkeleton rows={5} columns={4} />
            ) : students.length === 0 ? (
              <CardContent>
                <EmptyState
                  icon={<UserPlus className="h-6 w-6" />}
                  title="No students enrolled in this batch"
                  description="Add students by email or user ID to start monitoring their progress matrix."
                  action={
                    selectedBatch && (
                      <Button
                        size="sm"
                        leftIcon={<UserPlus className="h-4 w-4" />}
                        onClick={() => setEnrollOpen(true)}
                      >
                        Enroll Student
                      </Button>
                    )
                  }
                />
              </CardContent>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Enrolled</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead className="text-right">Percent</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((entry) => {
                    const pct = Math.max(0, Math.min(100, Math.round(entry.progress_percent ?? 0)));
                    return (
                      <TableRow key={entry.id}>
                        <TableCell>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {entry.student_name ?? `Student #${entry.student_id}`}
                          </p>
                          {entry.student_email && (
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {entry.student_email}
                            </p>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-slate-500 dark:text-slate-400">
                          {formatDate(entry.enrolled_at)}
                        </TableCell>
                        <TableCell className="w-48">
                          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                            <div
                              className={`h-full rounded-full transition-all ${
                                pct >= 75
                                  ? 'bg-emerald-500'
                                  : pct >= 40
                                    ? 'bg-indigo-500'
                                    : 'bg-amber-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-semibold">{pct}%</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </Card>
        </div>
      )}

      {/* Create Batch Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create New Batch"
        description="Assign students and an approved SME course to a BCAP or CRT campus cohort."
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={savingBatch}>
              Cancel
            </Button>
            <Button type="submit" form="create-batch-form" isLoading={savingBatch}>
              Create Batch
            </Button>
          </>
        }
      >
        <form id="create-batch-form" onSubmit={handleCreateBatch} className="space-y-4">
          <Input
            label="Batch Name"
            required
            placeholder="e.g., BCAP 2026 — PSG Tech Cohort A"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Region"
              required
              placeholder="e.g., Coimbatore / Chennai / Bengaluru"
              value={region}
              onChange={(e) => setRegion(e.target.value)}
            />
            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as BatchStatus)}
              options={[
                { value: 'upcoming', label: 'Upcoming' },
                { value: 'active', label: 'Active' },
                { value: 'completed', label: 'Completed' },
              ]}
            />
          </div>
          <Select
            label="Assigned Course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            placeholder={
              courses.length > 0
                ? 'Select an approved SME course...'
                : 'No SME courses available yet'
            }
            helperText={
              courses.length > 0
                ? `${courses.length} course(s) available from SME catalog.`
                : 'Ask the SME or LDM to publish a course before assigning.'
            }
            options={courses.map((c) => ({
              value: String(c.id),
              label: `${c.title} (${c.is_published ? 'Approved' : 'Draft'} · ${c.difficulty})`,
            }))}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Start Date"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
            <Input
              label="End Date"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
          {batchFormError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
              {batchFormError}
            </p>
          )}
        </form>
      </Modal>

      {/* Enroll Student Modal */}
      <Modal
        open={enrollOpen}
        onClose={() => setEnrollOpen(false)}
        title={`Enroll Student in ${selectedBatch?.name ?? 'Batch'}`}
        description="Provide the student's registered email address or user ID."
        footer={
          <>
            <Button variant="outline" onClick={() => setEnrollOpen(false)} disabled={enrolling}>
              Cancel
            </Button>
            <Button type="submit" form="enroll-student-form" isLoading={enrolling}>
              Enroll
            </Button>
          </>
        }
      >
        <form id="enroll-student-form" onSubmit={handleEnrollStudent} className="space-y-4">
          <Input
            label="Student Email or ID"
            required
            placeholder="student@institution.edu or 42"
            value={studentIdentifier}
            onChange={(e) => setStudentIdentifier(e.target.value)}
          />
          {enrollError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
              {enrollError}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}

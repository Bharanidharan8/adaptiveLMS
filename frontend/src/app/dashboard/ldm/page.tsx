'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { BookOpen, ClipboardList, Plus, Send, Users } from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { GroupedRowList, type GroupedRowItem } from '@/components/domain/GroupedRowList';
import { DetailSummaryCard } from '@/components/domain/DetailSummaryCard';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import { formatDate } from '@/lib/utils';
import type {
  Batch,
  Course,
  CourseRequest,
  ProgramTrack,
  RequestPriority,
} from '@/types';

const PRIORITY_DOT: Record<string, string> = {
  high: 'bg-rose-500',
  medium: 'bg-amber-400',
  low: 'bg-sky-400',
};

export default function LdmDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [requests, setRequests] = useState<CourseRequest[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [programFilter, setProgramFilter] = useState<'all' | ProgramTrack>('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  // Request Course from SME Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [topic, setTopic] = useState('');
  const [program, setProgram] = useState<ProgramTrack>('BCAP');
  const [targetBatch, setTargetBatch] = useState('');
  const [priority, setPriority] = useState<RequestPriority>('high');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.courseRequests.list(),
      api.courses.list({ is_published: true }),
      api.batches.list(),
    ]);

    setRequests(results[0].status === 'fulfilled' ? results[0].value : []);
    setCourses(results[1].status === 'fulfilled' ? results[1].value : []);
    setBatches(results[2].status === 'fulfilled' ? results[2].value : []);

    // Only surface an error banner if core courses/batches fail; course-requests endpoint may be pending backend implementation
    const coreFailure = [results[1], results[2]].find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;
    if (coreFailure) {
      setError(coreFailure.reason);
    } else if (results[0].status === 'rejected') {
      setError(results[0].reason);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const handleSubmitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !targetBatch.trim()) {
      setFormError('Course topic and target batch/class are required.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const created = await api.courseRequests.create({
        topic: topic.trim(),
        program,
        target_batch: targetBatch.trim(),
        priority,
        notes: notes.trim() || undefined,
      });
      setRequests((prev) => [created, ...prev]);
      toast.success('Course requested from SME', `${program}: "${created.topic}" queued.`);
      setModalOpen(false);
      setTopic('');
      setTargetBatch('');
      setNotes('');
    } catch (err) {
      setFormError(
        getErrorMessage(
          err,
          'Could not submit request. Ensure the /course-requests FastAPI endpoint is enabled.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRequests = requests.filter(
    (r) => programFilter === 'all' || r.program === programFilter
  );

  const toRequestRow = (r: CourseRequest): GroupedRowItem => ({
    id: String(r.id),
    code: `${r.program}-${r.id}`,
    title: `${r.topic} — ${r.target_batch}`,
    tagLabel: r.priority,
    tagDotClass: PRIORITY_DOT[r.priority] ?? 'bg-amber-400',
    dateLabel: formatDate(r.created_at),
    meta: r.status,
  });

  const pendingRows = filteredRequests
    .filter((r) => r.status === 'pending')
    .map(toRequestRow);
  const deliveredRows = filteredRequests
    .filter((r) => r.status === 'approved' || r.status === 'delivered')
    .map(toRequestRow);

  const approvedCourseRows: GroupedRowItem[] = courses.map((c) => ({
    id: String(c.id),
    code: `CRS-${c.id}`,
    title: c.title,
    href: '/dashboard/educator/batches',
    tagLabel: c.difficulty,
    tagDotClass: 'bg-emerald-400',
    meta: `${c.lab_count ?? 0} labs · Ready to deploy`,
  }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-baseline gap-2.5">
          <span className="text-2xl font-medium text-slate-400 sm:text-3xl dark:text-zinc-500">
            LDM
          </span>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 uppercase sm:text-3xl dark:text-white">
            {user?.name || 'BCAP / CRT Delivery'}
          </h1>
        </div>

        <Button
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
        >
          Request Course from SME
        </Button>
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
            <div className="flex flex-wrap items-center gap-2">
              {(['all', 'BCAP', 'CRT'] as const).map((track) => (
                <button
                  key={track}
                  type="button"
                  onClick={() => setProgramFilter(track)}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    programFilter === track
                      ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-950'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-400'
                  }`}
                >
                  {track === 'all' ? 'All Programs' : track}
                </button>
              ))}
            </div>

            <GroupedRowList
              title="Pending SME Requests"
              count={pendingRows.length}
              items={pendingRows}
              emptyText="No pending BCAP or CRT course requests. Use 'Request Course from SME' above."
            />

            <GroupedRowList
              title="Approved & Delivered by SME"
              count={deliveredRows.length}
              items={deliveredRows}
              emptyText="Approved course requests will appear here once fulfilled by SMEs."
            />

            <GroupedRowList
              title="SME Catalog Ready for Educators"
              count={approvedCourseRows.length}
              items={approvedCourseRows.slice(0, 6)}
              addHref="/dashboard/educator/batches"
              addLabel="Map courses to batches"
              emptyText="No published SME courses available yet."
            />
          </div>

          <div className="space-y-5 xl:col-span-4">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-zinc-800/80 dark:bg-[#111114] dark:shadow-none">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Delivery Quick Actions
                </h2>
                <Users className="h-4 w-4 text-slate-400 dark:text-zinc-500" />
              </div>
              <div className="space-y-2.5 text-sm">
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-left font-medium text-slate-800 transition-colors hover:border-indigo-300 dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-200 dark:hover:border-zinc-700"
                >
                  <span>Request BCAP / CRT Course</span>
                  <Send className="h-4 w-4 text-[#8b5cf6]" />
                </button>
                <Link
                  href="/dashboard/educator/batches"
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 font-medium text-slate-800 transition-colors hover:border-indigo-300 dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-200 dark:hover:border-zinc-700"
                >
                  <span>Map Courses to Batches</span>
                  <BookOpen className="h-4 w-4 text-emerald-400" />
                </Link>
              </div>
            </div>

            <DetailSummaryCard
              icon={<ClipboardList className="h-5 w-5" />}
              title="BCAP & CRT Delivery"
              subtitle="Coordinate SME course supply for deployed educators and campus cohorts."
              properties={[
                { label: 'Published Courses', value: courses.length },
                { label: 'Active Batches', value: batches.filter((b) => b.status === 'active').length },
                { label: 'Pending Requests', value: pendingRows.length },
                { label: 'Delivered Requests', value: deliveredRows.length },
              ]}
              progressStats={[
                { label: 'Requests', value: `${requests.length}`, dotColor: '#18181b' },
                { label: 'Pending', value: `${pendingRows.length}`, dotColor: '#f59e0b' },
                { label: 'Catalog', value: `${courses.length}`, dotColor: '#7c5dfa' },
              ]}
            />
          </div>
        </div>
      )}

      {/* Request Course from SME Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Request Course from SME"
        description="Submit a BCAP or CRT subject/module requirement for SME creation and approval."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="course-request-form"
              isLoading={submitting}
              leftIcon={<Send className="h-4 w-4" />}
            >
              Submit Request
            </Button>
          </>
        }
      >
        <form id="course-request-form" onSubmit={handleSubmitRequest} className="space-y-4">
          <Input
            label="Course Topic / Subject"
            required
            placeholder="e.g., DSA Foundations with Python & Problem Solving"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Target Program"
              value={program}
              onChange={(e) => setProgram(e.target.value as ProgramTrack)}
              options={[
                { value: 'BCAP', label: 'BCAP (Bridge / Campus Program)' },
                { value: 'CRT', label: 'CRT (Campus Recruitment Training)' },
              ]}
            />
            <Select
              label="Priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as RequestPriority)}
              options={[
                { value: 'high', label: 'High — Immediate Deployment' },
                { value: 'medium', label: 'Medium — Upcoming Batch' },
                { value: 'low', label: 'Low — Curriculum Backlog' },
              ]}
            />
          </div>
          <Input
            label="Target Batch / Class"
            required
            placeholder="e.g., BCAP 2026 — PSG Tech Cohort A (Coimbatore)"
            value={targetBatch}
            onChange={(e) => setTargetBatch(e.target.value)}
          />
          <Textarea
            label="Delivery Notes (Optional)"
            placeholder="Specify duration, language focus, prerequisite topics, or educator readiness needs..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
          />
          {formError && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
              {formError}
            </p>
          )}
        </form>
      </Modal>
    </div>
  );
}

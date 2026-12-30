'use client';

import { useCallback, useEffect, useState } from 'react';
import { Code2, Lightbulb, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { DifficultyBadge } from '@/components/domain/StatusBadge';
import { LabFormModal } from '@/components/domain/LabFormModal';
import { Card } from '@/components/ui/Card';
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
import { TableSkeleton } from '@/components/ui/Skeleton';
import type { Course, LabProblem } from '@/types';

export default function SmeLabsPage() {
  const toast = useToast();
  const [labs, setLabs] = useState<LabProblem[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<LabProblem | null>(null);
  const [deleting, setDeleting] = useState<LabProblem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([api.labs.list(), api.courses.list()]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setLabs(results[0].status === 'fulfilled' ? results[0].value : []);
    setCourses(results[1].status === 'fulfilled' ? results[1].value : []);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const courseMap = new Map(courses.map((c) => [String(c.id), c.title]));

  const filtered = labs.filter((lab) => {
    const matchesSearch =
      !search.trim() ||
      lab.title.toLowerCase().includes(search.toLowerCase()) ||
      lab.description.toLowerCase().includes(search.toLowerCase());
    const matchesCourse = !courseFilter || String(lab.course_id) === courseFilter;
    const matchesDifficulty = !difficultyFilter || lab.difficulty === difficultyFilter;
    return matchesSearch && matchesCourse && matchesDifficulty;
  });

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await api.labs.remove(deleting.id);
      setLabs((prev) => prev.filter((item) => String(item.id) !== String(deleting.id)));
      toast.success('Lab problem deleted', `"${deleting.title}" was removed.`);
      setDeleting(null);
    } catch (err) {
      toast.error('Delete failed', getErrorMessage(err, 'Could not delete lab problem.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Lab Problem Bank"
        description="Author prompts, starter code, expected outputs, test cases, and adaptive hints."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            New Lab Problem
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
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
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          placeholder="All courses"
          options={courses.map((c) => ({ value: String(c.id), label: c.title }))}
        />
        <Select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          placeholder="All difficulties"
          options={[
            { value: 'easy', label: 'Easy' },
            { value: 'medium', label: 'Medium' },
            { value: 'hard', label: 'Hard' },
          ]}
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
              description="Author your first coding lab with starter code and adaptive hints."
              action={
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  Create Lab Problem
                </Button>
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Title</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Hints</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((lab) => (
                <TableRow key={lab.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{lab.id}</TableCell>
                  <TableCell>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{lab.title}</p>
                    <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
                      {lab.description}
                    </p>
                  </TableCell>
                  <TableCell>
                    {lab.course_title ?? courseMap.get(String(lab.course_id)) ?? `Course #${lab.course_id}`}
                  </TableCell>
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
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditing(lab);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${lab.title}`}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        onClick={() => setDeleting(lab)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <LabFormModal
        key={editing ? String(editing.id) : formOpen ? 'new' : 'closed'}
        open={formOpen}
        lab={editing}
        courses={courses}
        onClose={() => setFormOpen(false)}
        onSaved={(saved, isNew) => {
          setLabs((prev) =>
            isNew
              ? [saved, ...prev]
              : prev.map((item) => (String(item.id) === String(saved.id) ? saved : item))
          );
        }}
      />

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete Lab Problem"
        description={`Are you sure you want to delete "${deleting?.title}"?`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="danger" isLoading={isDeleting} onClick={() => void handleDelete()}>
              Delete Lab
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Submissions and diagnostic records linked to this lab may also be removed.
        </p>
      </Modal>
    </div>
  );
}

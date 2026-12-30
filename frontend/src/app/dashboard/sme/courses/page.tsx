'use client';

import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { DifficultyBadge } from '@/components/domain/StatusBadge';
import { CourseFormModal } from '@/components/domain/CourseFormModal';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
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
import type { Course } from '@/types';

export default function SmeCoursesPage() {
  const toast = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Course | null>(null);
  const [deleting, setDeleting] = useState<Course | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.courses.list();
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
      void loadCourses();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadCourses]);

  const filtered = courses.filter(
    (c) =>
      !search.trim() ||
      c.title.toLowerCase().includes(search.toLowerCase()) ||
      c.description.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async () => {
    if (!deleting) return;
    setIsDeleting(true);
    try {
      await api.courses.remove(deleting.id);
      setCourses((prev) => prev.filter((item) => String(item.id) !== String(deleting.id)));
      toast.success('Course deleted', `"${deleting.title}" was removed.`);
      setDeleting(null);
    } catch (err) {
      toast.error('Delete failed', getErrorMessage(err, 'Could not delete course.'));
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Course Management"
        description="Create, edit, publish, and manage adaptive LMS courses."
        actions={
          <Button
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditing(null);
              setFormOpen(true);
            }}
          >
            New Course
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          placeholder="Search courses..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadCourses()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<BookOpen className="h-6 w-6" />}
              title="No courses found"
              description="Create your first course to organize coding labs and adaptive modules."
              action={
                <Button
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  Create Course
                </Button>
              }
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Difficulty</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((course) => (
                <TableRow key={course.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{course.id}</TableCell>
                  <TableCell>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {course.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 max-w-lg text-xs text-slate-500 dark:text-slate-400">
                      {course.description || 'No description provided.'}
                    </p>
                  </TableCell>
                  <TableCell>
                    <DifficultyBadge difficulty={course.difficulty} />
                  </TableCell>
                  <TableCell>
                    <Badge variant={course.is_published ? 'success' : 'default'}>
                      {course.is_published ? 'Published' : 'Draft'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<Pencil className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setEditing(course);
                          setFormOpen(true);
                        }}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label={`Delete ${course.title}`}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700 dark:text-rose-400 dark:hover:bg-rose-950/50"
                        onClick={() => setDeleting(course)}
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

      <CourseFormModal
        key={editing ? String(editing.id) : formOpen ? 'new' : 'closed'}
        open={formOpen}
        course={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(saved, isNew) => {
          setCourses((prev) =>
            isNew
              ? [saved, ...prev]
              : prev.map((item) => (String(item.id) === String(saved.id) ? saved : item))
          );
        }}
      />

      <Modal
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        title="Delete Course"
        description={`Are you sure you want to permanently delete "${deleting?.title}"? Associated labs may also be affected.`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleting(null)} disabled={isDeleting}>
              Cancel
            </Button>
            <Button variant="danger" isLoading={isDeleting} onClick={() => void handleDelete()}>
              Delete Course
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-slate-400">
          This action cannot be undone.
        </p>
      </Modal>
    </div>
  );
}

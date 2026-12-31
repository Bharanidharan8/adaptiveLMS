'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, BookOpen, Users } from 'lucide-react';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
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
import type { Course, InternProfile } from '@/types';

export default function SmeInternsPage() {
  const toast = useToast();
  const [interns, setInterns] = useState<InternProfile[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  // Allot Course modal
  const [allotTarget, setAllotTarget] = useState<InternProfile | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [allotting, setAllotting] = useState(false);

  // Promote to Educator modal
  const [promoteTarget, setPromoteTarget] = useState<InternProfile | null>(null);
  const [promoting, setPromoting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([api.interns.list(), api.courses.list()]);
    setInterns(results[0].status === 'fulfilled' ? results[0].value : []);
    setCourses(results[1].status === 'fulfilled' ? results[1].value : []);
    if (results[0].status === 'rejected') {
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

  const handleAllot = async (e: FormEvent) => {
    e.preventDefault();
    if (!allotTarget || !selectedCourseId) return;
    setAllotting(true);
    try {
      const updated = await api.interns.allotCourse(allotTarget.id, selectedCourseId);
      setInterns((prev) =>
        prev.map((i) => (String(i.id) === String(updated.id) ? updated : i))
      );
      toast.success('Course allotted', `Assigned directly to ${allotTarget.name}.`);
      setAllotTarget(null);
      setSelectedCourseId('');
    } catch (err) {
      toast.error('Allotment failed', getErrorMessage(err, 'Could not allot course.'));
    } finally {
      setAllotting(false);
    }
  };

  const handlePromote = async () => {
    if (!promoteTarget) return;
    setPromoting(true);
    try {
      const res = await api.interns.promoteToEducator(promoteTarget.id);
      setInterns((prev) =>
        prev.map((i) =>
          String(i.id) === String(promoteTarget.id) ? { ...i, role: 'educator' } : i
        )
      );
      toast.success(
        'Promoted to Educator (Deployed)',
        `${res.user.name} moved to /dashboard/educator with ${res.preserved_courses_count} course(s) preserved.`
      );
      setPromoteTarget(null);
    } catch (err) {
      toast.error('Promotion failed', getErrorMessage(err, 'Could not promote intern.'));
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Interns & Promotion Lifecycle"
        description="Allot training courses directly to in-office interns and promote ready trainees to deployed educators while preserving all courses and progress."
      />

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={5} columns={5} />
        ) : interns.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Users className="h-6 w-6" />}
              title="No intern trainers found"
              description="In-office intern trainers registered with role 'intern' will appear here for SME course allotment and promotion to deployed educator."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trainee</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Senior Office Trainer</TableHead>
                <TableHead>Allotted Courses</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {interns.map((intern) => (
                <TableRow key={intern.id}>
                  <TableCell>
                    <p className="font-semibold text-slate-900 dark:text-zinc-100">
                      {intern.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">{intern.email}</p>
                  </TableCell>
                  <TableCell>
                    <Badge variant={intern.role === 'educator' ? 'success' : 'indigo'}>
                      {intern.role === 'educator' ? 'Educator (Deployed)' : 'Intern (In-Office)'}
                    </Badge>
                  </TableCell>
                  <TableCell>{intern.mentor_name || 'Office Mentor Pool'}</TableCell>
                  <TableCell>{intern.allotted_courses?.length ?? 0} course(s)</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={<BookOpen className="h-3.5 w-3.5" />}
                        onClick={() => {
                          setAllotTarget(intern);
                          setSelectedCourseId(courses[0] ? String(courses[0].id) : '');
                        }}
                      >
                        Allot Course
                      </Button>
                      {intern.role === 'intern' && (
                        <Button
                          size="sm"
                          rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
                          onClick={() => setPromoteTarget(intern)}
                        >
                          Promote to Educator (Deploy)
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Allot Course Modal */}
      <Modal
        open={Boolean(allotTarget)}
        onClose={() => setAllotTarget(null)}
        title={`Allot Course to ${allotTarget?.name ?? 'Intern'}`}
        description="Assign an SME training course directly to this in-office intern."
        footer={
          <>
            <Button variant="outline" onClick={() => setAllotTarget(null)} disabled={allotting}>
              Cancel
            </Button>
            <Button type="submit" form="allot-course-form" isLoading={allotting}>
              Allot Course
            </Button>
          </>
        }
      >
        <form id="allot-course-form" onSubmit={handleAllot} className="space-y-4">
          <Select
            label="Select Course"
            required
            value={selectedCourseId}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            placeholder="Choose a course..."
            options={courses.map((c) => ({
              value: String(c.id),
              label: `${c.title} (${c.difficulty})`,
            }))}
          />
        </form>
      </Modal>

      {/* Promote Confirmation Modal */}
      <Modal
        open={Boolean(promoteTarget)}
        onClose={() => setPromoteTarget(null)}
        title="Promote to Educator (Deploy)"
        description={`Promote ${promoteTarget?.name ?? 'this intern'} from Intern Trainer to Educator.`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setPromoteTarget(null)} disabled={promoting}>
              Cancel
            </Button>
            <Button isLoading={promoting} onClick={() => void handlePromote()}>
              Confirm Promotion
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600 dark:text-zinc-300">
          Their dashboard route will transition from <code>/dashboard/intern</code> to{' '}
          <code>/dashboard/educator</code> while preserving all{' '}
          <strong>{promoteTarget?.allotted_courses?.length ?? 0}</strong> allotted course(s) and
          learning progress.
        </p>
      </Modal>
    </div>
  );
}

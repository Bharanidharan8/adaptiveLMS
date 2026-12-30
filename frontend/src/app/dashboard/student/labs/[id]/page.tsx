'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Code2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { CodeWorkspace } from '@/components/domain/CodeWorkspace';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import type { ErrorDiagnosticEvent, LabProblem } from '@/types';

function WorkspaceContent() {
  const params = useParams<{ id: string }>();
  const labId = params?.id;
  const { user } = useAuth();

  const [lab, setLab] = useState<LabProblem | null>(null);
  const [diagnostics, setDiagnostics] = useState<ErrorDiagnosticEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const userId = user?.id;

  const loadLab = useCallback(async () => {
    if (!labId) return;
    setLoading(true);
    setError(null);
    try {
      const labData = await api.labs.get(labId);
      setLab(labData);
      try {
        const diagData = await api.diagnostics.list({
          lab_problem_id: labId,
          student_id: userId,
        });
        setDiagnostics(diagData);
      } catch {
        setDiagnostics([]);
      }
    } catch (err) {
      setError(err);
      setLab(null);
    } finally {
      setLoading(false);
    }
  }, [labId, userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadLab();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadLab]);

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link href="/dashboard/student/labs">
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to Labs
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-10 w-80" />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Skeleton className="h-[460px] rounded-xl xl:col-span-5" />
            <Skeleton className="h-[460px] rounded-xl xl:col-span-7" />
          </div>
        </div>
      ) : error !== null ? (
        <ErrorBanner error={error} onRetry={() => void loadLab()} />
      ) : !lab ? (
        <EmptyState
          icon={<Code2 className="h-6 w-6" />}
          title="Lab problem not found"
          description="The requested lab problem could not be found."
          action={
            <Link href="/dashboard/student/labs">
              <Button>Browse all labs</Button>
            </Link>
          }
        />
      ) : (
        <>
          <PageHeader
            title={lab.title}
            description="Read the prompt, explore adaptive hints, write your code, and submit for instant diagnostics."
          />
          <CodeWorkspace lab={lab} initialDiagnostics={diagnostics} />
        </>
      )}
    </div>
  );
}

export default function StudentLabWorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-80" />
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
            <Skeleton className="h-[460px] rounded-xl xl:col-span-5" />
            <Skeleton className="h-[460px] rounded-xl xl:col-span-7" />
          </div>
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}

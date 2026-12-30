'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity } from 'lucide-react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/layout/PageHeader';
import {
  ErrorTypeBarChart,
  ErrorTypePieChart,
  TrendAreaChart,
} from '@/components/domain/Charts';
import { ErrorDiagnosticCard } from '@/components/domain/ErrorDiagnosticCard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorBanner } from '@/components/ui/ErrorBanner';
import { Skeleton } from '@/components/ui/Skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import type { DiagnosticsAnalytics, ErrorDiagnosticEvent } from '@/types';

export default function SmeDiagnosticsPage() {
  const [analytics, setAnalytics] = useState<DiagnosticsAnalytics | null>(null);
  const [events, setEvents] = useState<ErrorDiagnosticEvent[]>([]);
  const [errorTypeFilter, setErrorTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    const results = await Promise.allSettled([
      api.diagnostics.analytics(),
      api.diagnostics.list({ error_type: errorTypeFilter || undefined }),
    ]);
    const firstRejected = results.find((r) => r.status === 'rejected') as
      | PromiseRejectedResult
      | undefined;

    setAnalytics(results[0].status === 'fulfilled' ? results[0].value : null);
    setEvents(results[1].status === 'fulfilled' ? results[1].value : []);
    if (firstRejected) setError(firstRejected.reason);
    setLoading(false);
  }, [errorTypeFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const byErrorType =
    analytics?.by_error_type ??
    Object.entries(
      events.reduce<Record<string, number>>((acc, ev) => {
        acc[ev.error_type] = (acc[ev.error_type] ?? 0) + 1;
        return acc;
      }, {})
    )
      .map(([error_type, count]) => ({ error_type, count }))
      .sort((a, b) => b.count - a.count);

  const byLab = analytics?.by_lab ?? [];
  const overTime = analytics?.over_time ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Error Diagnostic Analytics"
        description="Inspect aggregated error_diagnostic_events to pinpoint high-friction labs and refine adaptive hints."
        actions={
          <div className="w-48">
            <Select
              value={errorTypeFilter}
              onChange={(e) => setErrorTypeFilter(e.target.value)}
              placeholder="All error types"
              options={[
                { value: 'SyntaxError', label: 'SyntaxError' },
                { value: 'LogicError', label: 'LogicError' },
                { value: 'RuntimeError', label: 'RuntimeError' },
                { value: 'Timeout', label: 'Timeout' },
                { value: 'TypeError', label: 'TypeError' },
              ]}
            />
          </div>
        }
      />

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadData()} />}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-72 rounded-xl lg:col-span-2" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader>
                <CardTitle>Errors by Type</CardTitle>
                <CardDescription>Frequency of each diagnostic error category.</CardDescription>
              </CardHeader>
              <CardContent>
                <ErrorTypeBarChart data={byErrorType} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-5">
              <CardHeader>
                <CardTitle>Error Distribution</CardTitle>
                <CardDescription>Proportional breakdown across all events.</CardDescription>
              </CardHeader>
              <CardContent>
                <ErrorTypePieChart data={byErrorType} />
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Diagnostic Events Over Time</CardTitle>
              <CardDescription>Daily volume of captured coding errors.</CardDescription>
            </CardHeader>
            <CardContent>
              <TrendAreaChart data={overTime} dataLabel="Diagnostic Events" color="#f59e0b" />
            </CardContent>
          </Card>

          {byLab.length > 0 && (
            <Card className="overflow-hidden">
              <CardHeader>
                <CardTitle>Highest-Friction Lab Problems</CardTitle>
                <CardDescription>Labs generating the most diagnostic error events.</CardDescription>
              </CardHeader>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Lab Problem</TableHead>
                    <TableHead>Top Error Type</TableHead>
                    <TableHead className="text-right">Event Count</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byLab.map((row) => (
                    <TableRow key={row.lab_problem_id}>
                      <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                        {row.lab_title}
                      </TableCell>
                      <TableCell>{row.top_error_type ?? '—'}</TableCell>
                      <TableCell className="text-right font-semibold">{row.count}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          )}

          <div className="space-y-3">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recent Diagnostic Events ({events.length})
            </h2>
            {events.length === 0 ? (
              <EmptyState
                icon={<Activity className="h-6 w-6" />}
                title="No diagnostic events found"
                description="Events emitted by student submissions will appear here."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {events.slice(0, 12).map((event) => (
                  <ErrorDiagnosticCard key={event.id} event={event} showLabInfo />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Clock, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/layout/PageHeader';
import { KpiCard } from '@/components/domain/KpiCard';
import { AlertSeverityBadge, AlertStatusBadge } from '@/components/domain/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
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
import { KpiGridSkeleton, TableSkeleton } from '@/components/ui/Skeleton';
import { formatDateTime, formatPercent } from '@/lib/utils';
import type { EscalationAlert } from '@/types';

export default function ManagerEscalationsPage() {
  const [alerts, setAlerts] = useState<EscalationAlert[]>([]);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.alerts.list({
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
      });
      setAlerts(data);
    } catch (err) {
      setError(err);
      setAlerts([]);
    } finally {
      setLoading(false);
    }
  }, [severityFilter, statusFilter]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAlerts();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAlerts]);

  const openCount = alerts.filter((a) => a.status === 'open').length;
  const acknowledgedCount = alerts.filter((a) => a.status === 'acknowledged').length;
  const resolvedCount = alerts.filter((a) => a.status === 'resolved').length;
  const resolutionRate = alerts.length > 0 ? (resolvedCount / alerts.length) * 100 : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escalation SLA & Overview"
        description="Monitor escalation alert volume, resolution rates, and SLA health across all batches."
        actions={
          <div className="flex flex-wrap gap-2.5">
            <div className="w-40">
              <Select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                placeholder="All severities"
                options={[
                  { value: 'high', label: 'High' },
                  { value: 'medium', label: 'Medium' },
                  { value: 'low', label: 'Low' },
                ]}
              />
            </div>
            <div className="w-44">
              <Select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                placeholder="All statuses"
                options={[
                  { value: 'open', label: 'Open' },
                  { value: 'acknowledged', label: 'Acknowledged' },
                  { value: 'resolved', label: 'Resolved' },
                ]}
              />
            </div>
          </div>
        }
      />

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadAlerts()} />}

      {loading ? (
        <KpiGridSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            title="Open Alerts"
            value={openCount}
            subtitle="Awaiting acknowledgment"
            icon={<ShieldAlert className="h-5 w-5" />}
            accent={openCount > 0 ? 'rose' : 'emerald'}
          />
          <KpiCard
            title="Acknowledged"
            value={acknowledgedCount}
            subtitle="In progress by educators"
            icon={<Clock className="h-5 w-5" />}
            accent="amber"
          />
          <KpiCard
            title="Resolved"
            value={resolvedCount}
            subtitle="Closed escalations"
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="emerald"
          />
          <KpiCard
            title="Resolution Rate"
            value={formatPercent(resolutionRate)}
            subtitle={`${alerts.length} total alerts`}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accent="indigo"
          />
        </div>
      )}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : alerts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ShieldAlert className="h-6 w-6" />}
              title="No escalation alerts found"
              description="No alerts match the selected filters."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Batch / Region</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Resolved By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.map((alert) => (
                <TableRow key={alert.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{alert.id}</TableCell>
                  <TableCell className="font-medium text-slate-900 dark:text-slate-100">
                    {alert.student_name ?? `Student #${alert.student_id}`}
                  </TableCell>
                  <TableCell>
                    <p className="text-sm">{alert.batch_name ?? (alert.batch_id ? `Batch #${alert.batch_id}` : '—')}</p>
                    {alert.region && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">{alert.region}</p>
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="line-clamp-2 text-sm">{alert.reason}</p>
                  </TableCell>
                  <TableCell>
                    <AlertSeverityBadge severity={alert.severity} />
                  </TableCell>
                  <TableCell>
                    <AlertStatusBadge status={alert.status} />
                  </TableCell>
                  <TableCell className="text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
                    {formatDateTime(alert.created_at)}
                  </TableCell>
                  <TableCell className="text-xs text-slate-500 dark:text-slate-400">
                    {alert.resolver_name ?? (alert.resolved_by ? `User #${alert.resolved_by}` : '—')}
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

'use client';

import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Eye, ShieldAlert } from 'lucide-react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/layout/PageHeader';
import { AlertSeverityBadge, AlertStatusBadge } from '@/components/domain/StatusBadge';
import { AlertActionModal } from '@/components/domain/AlertActionModal';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Select';
import { Button } from '@/components/ui/Button';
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
import type { AlertStatus, EscalationAlert } from '@/types';

export default function EducatorAlertsPage() {
  const [alerts, setAlerts] = useState<EscalationAlert[]>([]);
  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [activeAlert, setActiveAlert] = useState<EscalationAlert | null>(null);
  const [defaultModalStatus, setDefaultModalStatus] = useState<AlertStatus | undefined>(undefined);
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
    let active = true;
    void api.alerts
      .list({
        severity: severityFilter || undefined,
        status: statusFilter || undefined,
      })
      .then((data) => {
        if (!active) return;
        setAlerts(data);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err);
        setAlerts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [severityFilter, statusFilter]);

  const openActionModal = (alert: EscalationAlert, nextStatus: AlertStatus) => {
    setDefaultModalStatus(nextStatus);
    setActiveAlert(alert);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Escalation Alerts Queue"
        description="Filter incoming learner escalations by severity and status, then acknowledge or resolve with notes."
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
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

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : alerts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<ShieldAlert className="h-6 w-6" />}
              title="No escalation alerts found"
              description="There are no escalation alerts matching your current filters."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Alert</TableHead>
                <TableHead>Student</TableHead>
                <TableHead>Reason</TableHead>
                <TableHead>Severity</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {alerts.map((alert) => (
                <TableRow key={alert.id}>
                  <TableCell className="font-mono text-xs text-slate-500">#{alert.id}</TableCell>
                  <TableCell>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {alert.student_name ?? `Student #${alert.student_id}`}
                    </p>
                    {alert.batch_name && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {alert.batch_name}
                      </p>
                    )}
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <p className="line-clamp-2 text-sm">{alert.reason}</p>
                    {alert.lab_title && (
                      <p className="mt-0.5 text-xs text-slate-400">{alert.lab_title}</p>
                    )}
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
                  <TableCell>
                    <div className="flex justify-end gap-1.5">
                      {alert.status === 'open' && (
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<Eye className="h-3.5 w-3.5" />}
                          onClick={() => openActionModal(alert, 'acknowledged')}
                        >
                          Acknowledge
                        </Button>
                      )}
                      {alert.status !== 'resolved' ? (
                        <Button
                          size="sm"
                          leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                          onClick={() => openActionModal(alert, 'resolved')}
                        >
                          Resolve
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openActionModal(alert, 'resolved')}
                        >
                          Update Note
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

      <AlertActionModal
        key={activeAlert ? `${activeAlert.id}-${defaultModalStatus}` : 'closed'}
        alert={activeAlert}
        defaultStatus={defaultModalStatus}
        onClose={() => setActiveAlert(null)}
        onUpdated={(updated) => {
          setAlerts((prev) =>
            prev.map((item) => (String(item.id) === String(updated.id) ? updated : item))
          );
        }}
      />
    </div>
  );
}

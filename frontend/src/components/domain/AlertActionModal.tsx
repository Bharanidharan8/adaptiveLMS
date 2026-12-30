'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Select } from '@/components/ui/Select';
import { api, getErrorMessage } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import type { AlertStatus, EscalationAlert } from '@/types';
import { AlertSeverityBadge, AlertStatusBadge } from './StatusBadge';

interface AlertActionModalProps {
  alert: EscalationAlert | null;
  defaultStatus?: AlertStatus;
  onClose: () => void;
  onUpdated: (updated: EscalationAlert) => void;
}

export function AlertActionModal({
  alert,
  defaultStatus,
  onClose,
  onUpdated,
}: AlertActionModalProps) {
  const toast = useToast();
  const [status, setStatus] = useState<AlertStatus>(
    defaultStatus ?? (alert?.status === 'open' ? 'acknowledged' : 'resolved')
  );
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!alert) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const updated = await api.alerts.update(alert.id, {
        status,
        note: note.trim() || undefined,
      });
      toast.success(
        `Alert #${alert.id} updated`,
        `Status changed to ${status}.`
      );
      onUpdated(updated);
      setNote('');
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update escalation alert.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={Boolean(alert)}
      onClose={onClose}
      title={`Update Escalation Alert #${alert.id}`}
      description="Acknowledge or resolve this student alert and optionally leave a note."
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="alert-action-form"
            isLoading={saving}
            leftIcon={
              status === 'resolved' ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )
            }
          >
            Save Update
          </Button>
        </>
      }
    >
      <form id="alert-action-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
          <div className="flex flex-wrap items-center gap-2">
            <AlertSeverityBadge severity={alert.severity} />
            <AlertStatusBadge status={alert.status} />
            {alert.batch_name && (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {alert.batch_name}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm font-medium text-slate-900 dark:text-slate-100">
            {alert.student_name ?? `Student #${alert.student_id}`}
          </p>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{alert.reason}</p>
        </div>

        <Select
          label="New Status"
          value={status}
          onChange={(e) => setStatus(e.target.value as AlertStatus)}
          options={[
            { value: 'open', label: 'Open' },
            { value: 'acknowledged', label: 'Acknowledged' },
            { value: 'resolved', label: 'Resolved' },
          ]}
        />

        <Textarea
          label="Educator Note (Optional)"
          placeholder="Document the intervention, 1:1 mentoring session, or follow-up action..."
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={4}
        />

        {error && (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-300">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

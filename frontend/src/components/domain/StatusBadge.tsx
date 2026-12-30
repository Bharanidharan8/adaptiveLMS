import { Badge } from '@/components/ui/Badge';
import {
  ALERT_SEVERITY_STYLES,
  ALERT_STATUS_STYLES,
  BATCH_STATUS_STYLES,
  DIFFICULTY_STYLES,
  SUBMISSION_STATUS_STYLES,
} from '@/lib/constants';
import { capitalize } from '@/lib/utils';
import type {
  AlertSeverity,
  AlertStatus,
  BatchStatus,
  Difficulty,
  SubmissionStatus,
} from '@/types';

export function DifficultyBadge({ difficulty }: { difficulty: Difficulty }) {
  return (
    <Badge variant="custom" className={DIFFICULTY_STYLES[difficulty] ?? DIFFICULTY_STYLES.medium}>
      {capitalize(difficulty)}
    </Badge>
  );
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  return (
    <Badge variant="custom" className={BATCH_STATUS_STYLES[status] ?? BATCH_STATUS_STYLES.active}>
      {capitalize(status)}
    </Badge>
  );
}

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus | 'unattempted' }) {
  return (
    <Badge
      variant="custom"
      className={SUBMISSION_STATUS_STYLES[status] ?? SUBMISSION_STATUS_STYLES.unattempted}
    >
      {capitalize(status)}
    </Badge>
  );
}

export function AlertSeverityBadge({ severity }: { severity: AlertSeverity }) {
  return (
    <Badge
      variant="custom"
      className={ALERT_SEVERITY_STYLES[severity] ?? ALERT_SEVERITY_STYLES.medium}
    >
      {capitalize(severity)}
    </Badge>
  );
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  return (
    <Badge variant="custom" className={ALERT_STATUS_STYLES[status] ?? ALERT_STATUS_STYLES.open}>
      {capitalize(status)}
    </Badge>
  );
}

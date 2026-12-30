import { AlertCircle, Clock, Lightbulb } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { formatDateTime } from '@/lib/utils';
import type { ErrorDiagnosticEvent } from '@/types';

interface ErrorDiagnosticCardProps {
  event: ErrorDiagnosticEvent;
  showLabInfo?: boolean;
}

const ERROR_VARIANT_MAP: Record<string, 'danger' | 'warning' | 'indigo' | 'info'> = {
  SyntaxError: 'indigo',
  LogicError: 'warning',
  RuntimeError: 'danger',
  Timeout: 'info',
  TypeError: 'indigo',
  IndentationError: 'warning',
};

export function ErrorDiagnosticCard({ event, showLabInfo = false }: ErrorDiagnosticCardProps) {
  const badgeVariant = ERROR_VARIANT_MAP[event.error_type] ?? 'danger';

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 transition-colors dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={badgeVariant}>
            <AlertCircle className="h-3 w-3" />
            {event.error_type}
          </Badge>
          {showLabInfo && (
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {event.lab_title ?? `Lab #${event.lab_problem_id}`}
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-xs text-slate-400">
          <Clock className="h-3 w-3" />
          {formatDateTime(event.detected_at)}
        </span>
      </div>

      <p className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 font-mono text-xs text-rose-700 dark:bg-slate-950 dark:text-rose-300">
        {event.error_message}
      </p>

      {event.hint_shown && (
        <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
          <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <span className="font-semibold">Adaptive hint shown: </span>
            {event.hint_shown}
          </div>
        </div>
      )}
    </div>
  );
}

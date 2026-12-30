'use client';

import { AlertTriangle, RefreshCw, WifiOff } from 'lucide-react';
import { ApiError } from '@/lib/api';
import { Button } from './Button';

interface ErrorBannerProps {
  error: unknown;
  title?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorBanner({ error, title, onRetry, className = '' }: ErrorBannerProps) {
  const isNetwork = error instanceof ApiError && error.code === 'NETWORK';
  const isNotFound = error instanceof ApiError && error.code === 'NOT_FOUND';
  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'An unexpected error occurred while loading data.';

  const heading =
    title ??
    (isNetwork
      ? 'Backend API is unreachable'
      : isNotFound
        ? 'Endpoint not yet implemented'
        : 'Unable to load data');

  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
        isNetwork || isNotFound
          ? 'border-amber-200 bg-amber-50/80 text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200'
          : 'border-rose-200 bg-rose-50/80 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-200'
      } ${className}`}
    >
      <div className="flex items-start gap-3">
        {isNetwork ? (
          <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
        ) : (
          <AlertTriangle
            className={`mt-0.5 h-5 w-5 shrink-0 ${
              isNotFound
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          />
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold">{heading}</p>
          <p className="mt-0.5 text-xs opacity-90">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          className="shrink-0 bg-white dark:bg-slate-900"
        >
          Retry
        </Button>
      )}
    </div>
  );
}

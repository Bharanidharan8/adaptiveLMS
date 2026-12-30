import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

export type KpiAccent = 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';

const ACCENT_ICON_CLASSES: Record<KpiAccent, string> = {
  indigo:
    'bg-gradient-to-br from-indigo-50 to-violet-100 text-indigo-600 ring-1 ring-indigo-200/60 dark:from-indigo-950/70 dark:to-violet-950/60 dark:text-indigo-400 dark:ring-indigo-800/50',
  emerald:
    'bg-gradient-to-br from-emerald-50 to-teal-100 text-emerald-600 ring-1 ring-emerald-200/60 dark:from-emerald-950/70 dark:to-teal-950/60 dark:text-emerald-400 dark:ring-emerald-800/50',
  amber:
    'bg-gradient-to-br from-amber-50 to-orange-100 text-amber-600 ring-1 ring-amber-200/60 dark:from-amber-950/70 dark:to-orange-950/60 dark:text-amber-400 dark:ring-amber-800/50',
  rose:
    'bg-gradient-to-br from-rose-50 to-pink-100 text-rose-600 ring-1 ring-rose-200/60 dark:from-rose-950/70 dark:to-pink-950/60 dark:text-rose-400 dark:ring-rose-800/50',
  sky:
    'bg-gradient-to-br from-sky-50 to-cyan-100 text-sky-600 ring-1 ring-sky-200/60 dark:from-sky-950/70 dark:to-cyan-950/60 dark:text-sky-400 dark:ring-sky-800/50',
};

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: ReactNode;
  accent?: KpiAccent;
  href?: string;
  className?: string;
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon,
  accent = 'indigo',
  href,
  className,
}: KpiCardProps) {
  const inner = (
    <div
      className={cn(
        'group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.03] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900',
        href && 'hover:border-indigo-300 dark:hover:border-indigo-700',
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{title}</p>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105',
            ACCENT_ICON_CLASSES[accent]
          )}
        >
          {icon}
        </div>
      </div>
      <div className="mt-3.5 flex items-baseline justify-between gap-2">
        <p className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {value}
        </p>
        {href && (
          <ArrowUpRight className="h-4 w-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-500" />
        )}
      </div>
      {subtitle && (
        <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
      )}
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block focus-visible:outline-none">
        {inner}
      </Link>
    );
  }
  return inner;
}

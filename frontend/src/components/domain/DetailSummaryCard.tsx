'use client';

import type { ReactNode } from 'react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from 'recharts';

export interface SummaryProperty {
  label: string;
  value: ReactNode;
}

export interface ProgressStat {
  label: string;
  value: string;
  dotColor: string;
}

interface DetailSummaryCardProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  properties: SummaryProperty[];
  progressStats?: ProgressStat[];
  chartData?: { label: string; value: number }[];
  footer?: ReactNode;
}

/**
 * High-contrast floating summary card: electric violet header + crisp white properties body
 * with compact progress sparkline (matches the uploaded reference aesthetic).
 */
export function DetailSummaryCard({
  icon,
  title,
  subtitle,
  properties,
  progressStats,
  chartData,
  footer,
}: DetailSummaryCardProps) {
  return (
    <div className="overflow-hidden rounded-3xl bg-white text-zinc-900 shadow-xl shadow-black/25 ring-1 ring-slate-200/80 dark:ring-white/10">
      {/* Electric Violet Header */}
      <div className="rounded-b-3xl bg-gradient-to-br from-[#7c5dfa] via-[#8b5cf6] to-[#6d28d9] p-5 text-white">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#6d28d9] shadow-sm">
          {icon}
        </div>
        <h3 className="mt-4 text-lg font-extrabold tracking-tight text-white">{title}</h3>
        <p className="mt-0.5 text-xs leading-relaxed text-violet-100">{subtitle}</p>
      </div>

      {/* Crisp White Properties Body */}
      <div className="space-y-4 p-5">
        <div>
          <p className="mb-2.5 text-xs font-bold tracking-wide text-zinc-900 uppercase">
            Properties
          </p>
          <dl className="space-y-2 text-sm">
            {properties.map((prop) => (
              <div key={prop.label} className="flex items-center justify-between gap-3">
                <dt className="text-xs font-medium text-zinc-500">{prop.label}</dt>
                <dd className="truncate text-right text-xs font-bold text-zinc-900">
                  {prop.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {progressStats && progressStats.length > 0 && (
          <div className="border-t border-zinc-100 pt-4">
            <p className="mb-2.5 text-xs font-bold tracking-wide text-zinc-900 uppercase">
              Progress
            </p>
            <div className="grid grid-cols-3 gap-2">
              {progressStats.map((stat) => (
                <div key={stat.label}>
                  <div className="flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: stat.dotColor }}
                    />
                    <span className="truncate">{stat.label}</span>
                  </div>
                  <p className="mt-0.5 text-xs font-extrabold text-zinc-900">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {chartData && chartData.length > 0 && (
          <div className="h-20 w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 4, right: 4, left: 4, bottom: 0 }}>
                <defs>
                  <linearGradient id="summaryVioletGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" hide />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#18181b',
                    borderColor: '#27272a',
                    color: '#fafafa',
                    borderRadius: '0.75rem',
                    fontSize: '11px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#7c5dfa"
                  strokeWidth={2}
                  fill="url(#summaryVioletGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}

        {footer && <div className="border-t border-zinc-100 pt-3">{footer}</div>}
      </div>
    </div>
  );
}

'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { Calendar, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface GroupedRowItem {
  id: string;
  code: string;
  title: string;
  href?: string;
  tagLabel?: string;
  tagDotClass?: string;
  dateLabel?: string;
  meta?: string;
  action?: ReactNode;
}

interface GroupedRowListProps {
  title: string;
  count: number;
  items: GroupedRowItem[];
  addHref?: string;
  addLabel?: string;
  emptyText?: string;
}

/**
 * Obsidian grouped horizontal row list inspired by modern dark project workspaces.
 */
export function GroupedRowList({
  title,
  count,
  items,
  addHref,
  addLabel = 'View all',
  emptyText = 'No items in this group yet.',
}: GroupedRowListProps) {
  return (
    <section className="space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <h2 className="text-[15px] font-bold tracking-tight text-slate-900 dark:text-zinc-100">
            {title}
          </h2>
          <span className="text-sm font-medium text-slate-400 dark:text-zinc-500">{count}</span>
        </div>
        {addHref && (
          <Link
            href={addHref}
            aria-label={addLabel}
            title={addLabel}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-200 text-slate-700 transition-transform hover:scale-105 hover:bg-slate-300 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-white"
          >
            <Plus className="h-4 w-4" />
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-5 text-sm text-slate-500 dark:border-zinc-800 dark:bg-[#111114]/60 dark:text-zinc-500">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((item) => {
            const content = (
              <div
                className={cn(
                  'group flex flex-col gap-2.5 rounded-2xl border border-slate-200/80 bg-white px-4 py-3.5 transition-all duration-150 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800/80 dark:bg-[#1c1c21] dark:hover:border-zinc-700 dark:hover:bg-[#222228]',
                  item.href && 'cursor-pointer hover:border-indigo-300'
                )}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="shrink-0 font-mono text-xs font-medium text-slate-400 dark:text-zinc-500">
                    {item.code}
                  </span>
                  <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-zinc-100 dark:group-hover:text-white">
                    {item.title}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  {item.tagLabel && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 dark:border-zinc-700/80 dark:bg-[#111114] dark:text-zinc-200">
                      <span
                        className={cn('h-2 w-2 rounded-full', item.tagDotClass ?? 'bg-violet-500')}
                      />
                      {item.tagLabel}
                    </span>
                  )}

                  {item.dateLabel && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-zinc-700/80 dark:bg-[#111114] dark:text-zinc-300">
                      <Calendar className="h-3 w-3 text-amber-500" />
                      {item.dateLabel}
                    </span>
                  )}

                  {item.meta && (
                    <span className="text-xs font-medium text-slate-500 dark:text-zinc-400">
                      {item.meta}
                    </span>
                  )}

                  {item.action}
                </div>
              </div>
            );

            if (item.href) {
              return (
                <Link key={item.id} href={item.href} className="block focus-visible:outline-none">
                  {content}
                </Link>
              );
            }
            return <div key={item.id}>{content}</div>;
          })}
        </div>
      )}
    </section>
  );
}

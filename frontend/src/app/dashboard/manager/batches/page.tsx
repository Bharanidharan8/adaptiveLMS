'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Layers, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { PageHeader } from '@/components/layout/PageHeader';
import { BatchStatusBadge } from '@/components/domain/StatusBadge';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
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
import { TableSkeleton } from '@/components/ui/Skeleton';
import { formatDate, formatPercent } from '@/lib/utils';
import type { Batch } from '@/types';

export default function ManagerBatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [search, setSearch] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const loadBatches = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.batches.list();
      setBatches(data);
    } catch (err) {
      setError(err);
      setBatches([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadBatches();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadBatches]);

  const regions = useMemo(
    () => Array.from(new Set(batches.map((b) => b.region).filter(Boolean))).sort(),
    [batches]
  );

  const filtered = batches.filter((b) => {
    const matchesSearch =
      !search.trim() ||
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      (b.region ?? '').toLowerCase().includes(search.toLowerCase()) ||
      (b.educator_name ?? '').toLowerCase().includes(search.toLowerCase());
    const matchesRegion = !regionFilter || b.region === regionFilter;
    const matchesStatus = !statusFilter || b.status === statusFilter;
    return matchesSearch && matchesRegion && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Batch Performance Comparison"
        description="Search and filter cohorts across regions to compare enrollment, completion, and open escalations."
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            placeholder="Search batch, region, educator..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select
          value={regionFilter}
          onChange={(e) => setRegionFilter(e.target.value)}
          placeholder="All regions"
          options={regions.map((r) => ({ value: r, label: r }))}
        />
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          placeholder="All statuses"
          options={[
            { value: 'active', label: 'Active' },
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'completed', label: 'Completed' },
            { value: 'archived', label: 'Archived' },
          ]}
        />
      </div>

      {error !== null && <ErrorBanner error={error} onRetry={() => void loadBatches()} />}

      <Card className="overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={6} />
        ) : filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Layers className="h-6 w-6" />}
              title="No matching batches"
              description="Try adjusting your search or filter selections."
            />
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch</TableHead>
                <TableHead>Region</TableHead>
                <TableHead>Course</TableHead>
                <TableHead>Schedule</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Students</TableHead>
                <TableHead>Completion</TableHead>
                <TableHead className="text-right">Open Alerts</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((batch) => {
                const pct = Math.max(0, Math.min(100, Math.round(batch.avg_progress ?? 0)));
                return (
                  <TableRow key={batch.id}>
                    <TableCell>
                      <p className="font-semibold text-slate-900 dark:text-slate-100">
                        {batch.name}
                      </p>
                      {batch.educator_name && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Educator: {batch.educator_name}
                        </p>
                      )}
                    </TableCell>
                    <TableCell>{batch.region || 'Global'}</TableCell>
                    <TableCell>{batch.course_title ?? (batch.course_id ? `Course #${batch.course_id}` : '—')}</TableCell>
                    <TableCell className="text-xs whitespace-nowrap text-slate-500 dark:text-slate-400">
                      {formatDate(batch.start_date)} – {formatDate(batch.end_date)}
                    </TableCell>
                    <TableCell>
                      <BatchStatusBadge status={batch.status} />
                    </TableCell>
                    <TableCell>{batch.student_count ?? 0}</TableCell>
                    <TableCell className="min-w-[140px]">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div
                            className={`h-full rounded-full ${
                              pct >= 75
                                ? 'bg-emerald-500'
                                : pct >= 40
                                  ? 'bg-indigo-500'
                                  : 'bg-amber-500'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-9 text-right text-xs font-semibold">
                          {formatPercent(pct)}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {batch.open_alerts_count ?? 0}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}

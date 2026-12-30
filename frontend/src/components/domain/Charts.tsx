'use client';

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CHART_PALETTE, ERROR_TYPE_COLORS } from '@/lib/constants';
import { useTheme } from '@/context/ThemeContext';

function useChartColors() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  return {
    grid: isDark ? '#1e293b' : '#e2e8f0',
    axis: isDark ? '#94a3b8' : '#64748b',
    tooltipBg: isDark ? '#0f172a' : '#ffffff',
    tooltipBorder: isDark ? '#334155' : '#e2e8f0',
    tooltipText: isDark ? '#f1f5f9' : '#0f172a',
  };
}

interface ErrorTypeBarDatum {
  error_type: string;
  count: number;
}

export function ErrorTypeBarChart({ data }: { data: ErrorTypeBarDatum[] }) {
  const colors = useChartColors();
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No diagnostic error data available yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
          <XAxis
            dataKey="error_type"
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={{ stroke: colors.grid }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: colors.tooltipBg,
              borderColor: colors.tooltipBorder,
              color: colors.tooltipText,
              borderRadius: '0.75rem',
              fontSize: '0.75rem',
            }}
          />
          <Bar dataKey="count" name="Events" radius={[6, 6, 0, 0]} maxBarSize={52}>
            {data.map((entry, idx) => (
              <Cell
                key={entry.error_type}
                fill={ERROR_TYPE_COLORS[entry.error_type] ?? CHART_PALETTE[idx % CHART_PALETTE.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ErrorTypePieChart({ data }: { data: ErrorTypeBarDatum[] }) {
  const colors = useChartColors();
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No error distribution data yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="count"
            nameKey="error_type"
            cx="50%"
            cy="46%"
            innerRadius={56}
            outerRadius={92}
            paddingAngle={3}
          >
            {data.map((entry, idx) => (
              <Cell
                key={entry.error_type}
                fill={ERROR_TYPE_COLORS[entry.error_type] ?? CHART_PALETTE[idx % CHART_PALETTE.length]}
              />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              backgroundColor: colors.tooltipBg,
              borderColor: colors.tooltipBorder,
              color: colors.tooltipText,
              borderRadius: '0.75rem',
              fontSize: '0.75rem',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

interface TrendDatum {
  date: string;
  count: number;
}

export function TrendAreaChart({
  data,
  dataLabel = 'Events',
  color = '#6366f1',
}: {
  data: TrendDatum[];
  dataLabel?: string;
  color?: string;
}) {
  const colors = useChartColors();
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No time-series data available yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
          <defs>
            <linearGradient id={`areaGrad-${dataLabel.replace(/\s+/g, '')}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.28} />
              <stop offset="95%" stopColor={color} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={{ stroke: colors.grid }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: colors.tooltipBg,
              borderColor: colors.tooltipBorder,
              color: colors.tooltipText,
              borderRadius: '0.75rem',
              fontSize: '0.75rem',
            }}
          />
          <Area
            type="monotone"
            dataKey="count"
            name={dataLabel}
            stroke={color}
            strokeWidth={2}
            fill={`url(#areaGrad-${dataLabel.replace(/\s+/g, '')})`}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

interface BatchMetricDatum {
  name: string;
  progress: number;
  students?: number;
}

export function BatchProgressBarChart({ data }: { data: BatchMetricDatum[] }) {
  const colors = useChartColors();
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No batch progress metrics available yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={{ stroke: colors.grid }}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            unit="%"
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => [`${Math.round(Number(value))}%`, 'Avg Completion']}
            contentStyle={{
              backgroundColor: colors.tooltipBg,
              borderColor: colors.tooltipBorder,
              color: colors.tooltipText,
              borderRadius: '0.75rem',
              fontSize: '0.75rem',
            }}
          />
          <Bar
            dataKey="progress"
            name="Avg Completion"
            fill="#6366f1"
            radius={[6, 6, 0, 0]}
            maxBarSize={48}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface RegionSummaryDatum {
  region: string;
  completion: number;
  batches: number;
}

export function RegionPerformanceChart({ data }: { data: RegionSummaryDatum[] }) {
  const colors = useChartColors();
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No regional data available yet.
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 20, left: 16, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={colors.grid} horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 100]}
            unit="%"
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={{ stroke: colors.grid }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="region"
            width={100}
            tick={{ fill: colors.axis, fontSize: 12 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            formatter={(value) => [`${Math.round(Number(value))}%`, 'Avg Completion']}
            contentStyle={{
              backgroundColor: colors.tooltipBg,
              borderColor: colors.tooltipBorder,
              color: colors.tooltipText,
              borderRadius: '0.75rem',
              fontSize: '0.75rem',
            }}
          />
          <Bar dataKey="completion" name="Avg Completion" radius={[0, 6, 6, 0]} maxBarSize={32}>
            {data.map((entry, idx) => (
              <Cell key={entry.region} fill={CHART_PALETTE[idx % CHART_PALETTE.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

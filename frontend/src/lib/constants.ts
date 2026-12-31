import type {
  AlertSeverity,
  AlertStatus,
  BatchStatus,
  Difficulty,
  SubmissionStatus,
  UserRole,
} from '@/types';

export interface RoleDefinition {
  label: string;
  shortLabel: string;
  description: string;
  homeRoute: string;
  badgeClass: string;
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  student: {
    label: 'Student',
    shortLabel: 'Student',
    description: 'Enroll in courses, solve interactive coding labs, and learn from adaptive hints.',
    homeRoute: '/dashboard/student',
    badgeClass:
      'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800/70',
  },
  intern: {
    label: 'Intern Trainer',
    shortLabel: 'Intern',
    description:
      'In-office trainee completing SME-allotted courses under Senior Office Trainer guidance before deployment.',
    homeRoute: '/dashboard/intern',
    badgeClass:
      'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/60 dark:text-violet-300 dark:border-violet-800/70',
  },
  educator: {
    label: 'Educator',
    shortLabel: 'Educator',
    description:
      'Deployed trainer managing BCAP/CRT batches, student progress, escalation alerts, and lab reviews.',
    homeRoute: '/dashboard/educator',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/70',
  },
  ldm: {
    label: 'Learning & Delivery Manager',
    shortLabel: 'LDM',
    description:
      'Manages BCAP and CRT delivery needs, requests courses from SMEs, and maps approved courses to deployed educators.',
    homeRoute: '/dashboard/ldm',
    badgeClass:
      'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-950/60 dark:text-fuchsia-300 dark:border-fuchsia-800/70',
  },
  sme: {
    label: 'Subject Matter Expert',
    shortLabel: 'SME',
    description:
      'Authors courses and lab problems, allots training courses to interns, approves LDM requests, and analyzes error diagnostics.',
    homeRoute: '/dashboard/sme',
    badgeClass:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/70',
  },
  regional_manager: {
    label: 'Regional Manager',
    shortLabel: 'Manager',
    description: 'Track regional KPIs, compare batch performance, and oversee escalation SLAs.',
    homeRoute: '/dashboard/manager',
    badgeClass:
      'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/70',
  },
};

export const ROLE_OPTIONS: { value: UserRole; label: string; description: string }[] = [
  { value: 'student', label: 'Student', description: ROLE_DEFINITIONS.student.description },
  { value: 'intern', label: 'Intern Trainer (In-Office)', description: ROLE_DEFINITIONS.intern.description },
  { value: 'educator', label: 'Educator (Deployed Trainer)', description: ROLE_DEFINITIONS.educator.description },
  { value: 'ldm', label: 'Learning & Delivery Manager (LDM)', description: ROLE_DEFINITIONS.ldm.description },
  { value: 'sme', label: 'Subject Matter Expert (SME)', description: ROLE_DEFINITIONS.sme.description },
  {
    value: 'regional_manager',
    label: 'Regional Manager',
    description: ROLE_DEFINITIONS.regional_manager.description,
  },
];

export const ROLE_ROUTE_PREFIXES: Record<UserRole, string> = {
  student: '/dashboard/student',
  intern: '/dashboard/intern',
  educator: '/dashboard/educator',
  ldm: '/dashboard/ldm',
  sme: '/dashboard/sme',
  regional_manager: '/dashboard/manager',
};

export const DIFFICULTY_STYLES: Record<Difficulty, string> = {
  easy: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  medium:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  hard: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
};

export const BATCH_STATUS_STYLES: Record<BatchStatus, string> = {
  active:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  upcoming:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  completed:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  archived:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
};

export const SUBMISSION_STATUS_STYLES: Record<SubmissionStatus | 'unattempted', string> = {
  passed:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  failed:
    'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  pending:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  unattempted:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export const ALERT_SEVERITY_STYLES: Record<AlertSeverity, string> = {
  low: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  medium:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  high: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
};

export const ALERT_STATUS_STYLES: Record<AlertStatus, string> = {
  open: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
  acknowledged:
    'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  resolved:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
};

export const ERROR_TYPE_COLORS: Record<string, string> = {
  SyntaxError: '#6366f1',
  LogicError: '#f59e0b',
  RuntimeError: '#ef4444',
  Timeout: '#0ea5e9',
  TypeError: '#8b5cf6',
  IndentationError: '#10b981',
};

export const CHART_PALETTE = [
  '#6366f1', // indigo-500
  '#0ea5e9', // sky-500
  '#10b981', // emerald-500
  '#f59e0b', // amber-500
  '#f43f5e', // rose-500
  '#8b5cf6', // violet-500
  '#64748b', // slate-500
];

export const TOKEN_STORAGE_KEY = 'adaptive_lms_token';
export const USER_STORAGE_KEY = 'adaptive_lms_user';
export const THEME_STORAGE_KEY = 'adaptive_lms_theme';

export function getRoleFromPath(pathname: string): UserRole | null {
  for (const [role, prefix] of Object.entries(ROLE_ROUTE_PREFIXES) as [UserRole, string][]) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return role;
    }
  }
  return null;
}

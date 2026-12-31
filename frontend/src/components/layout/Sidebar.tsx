'use client';

import type { ComponentType } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Code2,
  FileCheck2,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ShieldAlert,
  TerminalSquare,
  Users,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserRole } from '@/types';
import { RoleBadge } from './RoleBadge';

interface NavItem {
  label: string;
  href: string;
  icon: ComponentType<{ className?: string }>;
  exact?: boolean;
}

const ROLE_MENU_ITEMS: Record<UserRole, NavItem[]> = {
  student: [
    { label: 'Overview', href: '/dashboard/student', icon: LayoutDashboard, exact: true },
    { label: 'My Courses', href: '/dashboard/student/courses', icon: BookOpen },
    { label: 'Submissions', href: '/dashboard/student/submissions', icon: FileCheck2 },
  ],
  intern: [
    { label: 'Overview', href: '/dashboard/intern', icon: LayoutDashboard, exact: true },
    { label: 'My Training Courses', href: '/dashboard/intern', icon: BookOpen },
  ],
  educator: [
    { label: 'Overview', href: '/dashboard/educator', icon: LayoutDashboard, exact: true },
    { label: 'Batches', href: '/dashboard/educator/batches', icon: Users },
    { label: 'Escalation Alerts', href: '/dashboard/educator/alerts', icon: AlertTriangle },
  ],
  ldm: [
    { label: 'Delivery Overview', href: '/dashboard/ldm', icon: LayoutDashboard, exact: true },
    { label: 'Batches & Mapping', href: '/dashboard/educator/batches', icon: Users },
  ],
  sme: [
    { label: 'Overview', href: '/dashboard/sme', icon: LayoutDashboard, exact: true },
    { label: 'Courses', href: '/dashboard/sme/courses', icon: BookOpen },
    { label: 'Interns & Promotion', href: '/dashboard/sme/interns', icon: Users },
    { label: 'Error Diagnostics', href: '/dashboard/sme/diagnostics', icon: Activity },
  ],
  regional_manager: [
    { label: 'Executive Overview', href: '/dashboard/manager', icon: BarChart3, exact: true },
    { label: 'Batch Performance', href: '/dashboard/manager/batches', icon: Layers },
    { label: 'Escalations & SLA', href: '/dashboard/manager/escalations', icon: ShieldAlert },
  ],
};

const ROLE_WORKSPACE_ITEMS: Record<UserRole, NavItem[]> = {
  student: [
    { label: 'Lab Problems', href: '/dashboard/student/labs', icon: Code2 },
    { label: 'Code Editor', href: '/dashboard/editor', icon: TerminalSquare },
  ],
  intern: [
    { label: 'Code Editor', href: '/dashboard/editor', icon: TerminalSquare },
  ],
  educator: [
    { label: 'Submissions & Code', href: '/dashboard/educator/submissions', icon: FileCheck2 },
    { label: 'Code Editor', href: '/dashboard/editor', icon: TerminalSquare },
  ],
  ldm: [
    { label: 'Code Editor', href: '/dashboard/editor', icon: TerminalSquare },
  ],
  sme: [
    { label: 'Lab Bank', href: '/dashboard/sme/labs', icon: Code2 },
    { label: 'Code Editor', href: '/dashboard/editor', icon: TerminalSquare },
  ],
  regional_manager: [
    { label: 'Code Editor', href: '/dashboard/editor', icon: TerminalSquare },
  ],
};

interface SidebarProps {
  role: UserRole;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  role,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();
  const menuItems = ROLE_MENU_ITEMS[role] ?? [];
  const workspaceItems = ROLE_WORKSPACE_ITEMS[role] ?? [];

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderNavLink = (item: NavItem, isMobile: boolean) => {
    const Icon = item.icon;
    const active = isActive(item);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={isMobile ? onCloseMobile : undefined}
        title={collapsed && !isMobile ? item.label : undefined}
        className={cn(
          'group flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-medium transition-all duration-150',
          collapsed && !isMobile && 'justify-center px-2',
          active
            ? 'bg-zinc-900 text-white shadow-sm dark:bg-white dark:text-zinc-950'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
        )}
      >
        <Icon
          className={cn(
            'h-[18px] w-[18px] shrink-0 transition-colors',
            active
              ? 'text-white dark:text-zinc-950'
              : 'text-slate-400 group-hover:text-slate-700 dark:text-zinc-500 dark:group-hover:text-zinc-200'
          )}
        />
        {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  const sidebarContent = (isMobile: boolean) => (
    <div className="flex h-full flex-col bg-white dark:bg-[#09090b]">
      {/* Brand */}
      <div
        className={cn(
          'flex h-16 shrink-0 items-center px-5',
          collapsed && !isMobile ? 'justify-center px-2' : 'justify-between'
        )}
      >
        <Link
          href={menuItems[0]?.href ?? '/dashboard/student'}
          onClick={isMobile ? onCloseMobile : undefined}
          className="flex items-center gap-2.5 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#7c5dfa] to-[#6d28d9] text-white shadow-md shadow-violet-500/30">
            <GraduationCap className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-[15px] font-bold tracking-tight text-slate-900 dark:text-white">
                Adaptive LMS
              </p>
            </div>
          )}
        </Link>

        {isMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Quick Action Pill */}
      {(!collapsed || isMobile) && (
        <div className="px-4 pt-1 pb-3">
          <Link
            href="/dashboard/editor"
            onClick={isMobile ? onCloseMobile : undefined}
            className="flex w-full items-center justify-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-100 dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-100 dark:hover:bg-[#27272d]"
          >
            <TerminalSquare className="h-3.5 w-3.5 text-[#8b5cf6]" />
            <span>Open Code Editor</span>
          </Link>
        </div>
      )}

      {/* Navigation */}
      <nav aria-label="Dashboard navigation" className="flex-1 space-y-6 overflow-y-auto px-3 py-3">
        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-4 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-zinc-600">
              Menu
            </p>
          )}
          {menuItems.map((item) => renderNavLink(item, isMobile))}
        </div>

        <div className="space-y-1">
          {(!collapsed || isMobile) && (
            <p className="px-4 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-zinc-600">
              Workspace
            </p>
          )}
          {workspaceItems.map((item) => renderNavLink(item, isMobile))}
        </div>
      </nav>

      {/* Role Indicator & Collapse */}
      <div className="space-y-2 border-t border-slate-200 p-3 dark:border-zinc-900">
        {(!collapsed || isMobile) && (
          <div className="px-2 py-1">
            <RoleBadge role={role} />
          </div>
        )}
        {!isMobile && (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cn(
              'flex w-full cursor-pointer items-center gap-2 rounded-full px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-500 dark:hover:bg-zinc-900 dark:hover:text-zinc-200',
              collapsed && 'justify-center px-2'
            )}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Collapse sidebar</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          'hidden shrink-0 border-r border-slate-200 transition-[width] duration-200 lg:block dark:border-zinc-900',
          collapsed ? 'w-[76px]' : 'w-64'
        )}
      >
        <div className="sticky top-0 h-screen">{sidebarContent(false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs dark:bg-black/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-72 max-w-[85vw] border-r border-slate-200 shadow-2xl dark:border-zinc-900">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Menu } from 'lucide-react';
import { api } from '@/lib/api';
import { ROLE_DEFINITIONS } from '@/lib/constants';
import type { UserRole } from '@/types';
import { ThemeToggle } from './ThemeToggle';
import { UserMenu } from './UserMenu';

interface NavbarProps {
  role: UserRole;
  onOpenMobileMenu: () => void;
}

type ApiStatus = 'checking' | 'connected' | 'offline';

export function Navbar({ role, onOpenMobileMenu }: NavbarProps) {
  const [apiStatus, setApiStatus] = useState<ApiStatus>('checking');

  useEffect(() => {
    let active = true;
    async function checkHealth() {
      try {
        await api.health.db();
        if (active) setApiStatus('connected');
      } catch {
        if (active) setApiStatus('offline');
      }
    }
    checkHealth();
    return () => {
      active = false;
    };
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-zinc-900 dark:bg-[#09090b]/90">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-sm font-medium text-slate-400 dark:text-zinc-500">Portal</span>
          <span className="text-sm font-bold tracking-wider text-slate-900 uppercase dark:text-white">
            {ROLE_DEFINITIONS[role].label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3">
        <div
          title={
            apiStatus === 'connected'
              ? 'FastAPI backend & PostgreSQL connected'
              : apiStatus === 'offline'
                ? 'FastAPI backend unreachable'
                : 'Checking API health...'
          }
          className="hidden items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600 md:inline-flex dark:border-zinc-800 dark:bg-[#1c1c21] dark:text-zinc-300"
        >
          <span
            className={`h-2 w-2 rounded-full ${
              apiStatus === 'connected'
                ? 'bg-emerald-400'
                : apiStatus === 'offline'
                  ? 'bg-rose-500'
                  : 'animate-pulse bg-amber-400'
            }`}
          />
          <span>
            {apiStatus === 'connected'
              ? 'API Connected'
              : apiStatus === 'offline'
                ? 'API Offline'
                : 'Connecting...'}
          </span>
        </div>

        <ThemeToggle />
        <UserMenu />
      </div>
    </header>
  );
}

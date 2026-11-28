import { useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  FilePlus2,
  FileText,
  FolderSearch,
  LayoutDashboard,
  LogOut,
  ScrollText,
  Search,
  Settings as SettingsIcon,
} from 'lucide-react';
import { PramaanMark, Wordmark } from '../ui/primitives';
import { OfflineBanner } from '../ui/states';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import { useAuth, useConnection } from '../../state/appState';
import { appConfig } from '../../config/env';
import { formatRelativeTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/cases', label: 'Case queue', icon: FolderSearch },
  { to: '/cases/new', label: 'New screening', icon: FilePlus2 },
  { to: '/reports', label: 'Evidence reports', icon: FileText },
  { to: '/audit', label: 'Audit log', icon: ScrollText },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

function EnvironmentBadge() {
  const label = appConfig.appEnvironment === 'demo' ? 'Demo environment' : appConfig.appEnvironment;
  return (
    <span >
    </span>
  );
}

function GlobalSearch() {
  const navigate = useNavigate();
  const [value, setValue] = useState('');

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    navigate(`/cases?query=${encodeURIComponent(value.trim())}`);
  }

  return (
    <form onSubmit={onSubmit} role="search" className="hidden min-w-0 flex-1 max-w-md md:block">
      <label htmlFor="global-case-search" className="sr-only">
        Search cases by ID, initials or checkpoint
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          id="global-case-search"
          type="search"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Search case ID, initials or checkpoint"
          className="h-10 w-full rounded-md border border-border bg-bg pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
        />
      </div>
    </form>
  );
}

function NotificationsMenu() {
  const [open, setOpen] = useState(false);
  const { data } = useAsync(() => casesApi.getRecentActivity(5), []);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        aria-label="Notifications"
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-navy-50 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {data && data.length > 0 && (
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-80 rounded-lg border border-border bg-white p-2 shadow-lg">
          <p className="px-2 py-1 text-xs font-medium uppercase tracking-normal text-slate-400">Recent activity</p>
          <ul className="max-h-72 overflow-y-auto">
            {(data ?? []).map((event) => (
              <li key={event.id} className="rounded-md px-2 py-2 text-sm hover:bg-navy-50">
                <p className="text-slate-700">{event.description}</p>
                <p className="mt-0.5 text-xs text-slate-400">
                  {event.caseId} · {formatRelativeTime(event.timestamp)}
                </p>
              </li>
            ))}
            {(!data || data.length === 0) && <li className="px-2 py-3 text-sm text-slate-500">No recent activity.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}

function ProfileMenu() {
  const { officer, signOut } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  if (!officer) return null;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="true"
        className="flex items-center gap-2 rounded-full py-1 pl-1 pr-2 hover:bg-navy-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white">
          {officer.initials}
        </span>
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-sm font-medium text-navy">{officer.name}</span>
          <span className="block text-xs text-slate-500">{officer.badgeId}</span>
        </span>
        <ChevronDown className="hidden h-4 w-4 text-slate-400 sm:block" aria-hidden="true" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 rounded-lg border border-border bg-white p-2 shadow-lg">
          <div className="border-b border-border px-2 pb-2">
            <p className="text-sm font-medium text-navy">{officer.name}</p>
            <p className="text-xs text-slate-500">{officer.role}</p>
            <p className="text-xs text-slate-500">{officer.checkpoint}</p>
          </div>
          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="mt-2 flex items-center gap-2 rounded-md px-2 py-2 text-sm text-slate-700 hover:bg-navy-50"
          >
            <SettingsIcon className="h-4 w-4" aria-hidden="true" />
            Settings
          </Link>
          <button
            type="button"
            onClick={() => {
              signOut();
              navigate('/login');
            }}
            className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm text-danger hover:bg-danger-50"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

function SideNav() {
  return (
    <nav aria-label="Primary" className="border-border md:w-60 md:shrink-0 md:border-r md:bg-white">
      <ul className="flex gap-1 overflow-x-auto px-2 py-2 md:flex-col md:gap-1 md:overflow-visible md:px-3 md:py-4">
        {navItems.map((item) => (
          <li key={item.to} className="shrink-0 md:shrink">
            <NavLink
              to={item.to}
              end={item.to === '/dashboard'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 whitespace-nowrap rounded-md px-3 py-2.5 text-sm font-medium transition-colors duration-200',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action',
                  isActive ? 'bg-action-50 text-action-600' : 'text-slate-600 hover:bg-navy-50 hover:text-navy',
                )
              }
            >
              <item.icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const { status } = useConnection();

  return (
    <div className="min-h-screen bg-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-navy focus:shadow-lg"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-20 border-b border-border bg-white">
        <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
          <Link to="/dashboard" className="flex items-center gap-2 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action">
            <PramaanMark size={30} />
            <span className="hidden sm:inline">
              <Wordmark className="text-xl text-navy" />
            </span>
          </Link>
          <EnvironmentBadge />
          <GlobalSearch />
          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            <NotificationsMenu />
            <ProfileMenu />
          </div>
        </div>
      </header>

      {status !== 'online' && <OfflineBanner degraded={status === 'degraded'} />}

      <div className="flex flex-col md:flex-row">
        <SideNav />
        <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 focus:outline-none sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      <footer className="border-t border-border bg-white px-4 py-4 sm:px-6">
        <div className="flex flex-col gap-2 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>Authorized personnel only. Access is logged and monitored in accordance with departmental policy.</p>
          <div className="flex items-center gap-4">
            <Link to="/settings" className="underline-offset-2 hover:text-navy hover:underline">
              Privacy &amp; data handling
            </Link>
            <span>
              <Wordmark className="text-sm text-slate-500" /> {appConfig.appVersion}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

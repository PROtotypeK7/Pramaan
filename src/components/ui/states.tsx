import type { ReactNode } from 'react';
import { AlertTriangle, Inbox, RefreshCw, ShieldAlert, WifiOff } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Button } from './primitives';

// ---------------------------------------------------------------------------
// Skeleton
// ---------------------------------------------------------------------------
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn('animate-pulse rounded-md bg-slate-200 motion-reduce:animate-none', className)}
      aria-hidden="true"
    />
  );
}

export function SkeletonLines({ count = 3, className }: { count?: number; className?: string }) {
  return (
    <div className={cn('space-y-2', className)} role="status" aria-label="Loading content">
      {Array.from({ length: count }).map((_, i) => (
        <Skeleton key={i} className={cn('h-4', i === count - 1 ? 'w-2/3' : 'w-full')} />
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}

export function SkeletonTable({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading table">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex gap-4">
          <Skeleton className="h-10 flex-1" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-10 w-28" />
          <Skeleton className="h-10 w-20" />
        </div>
      ))}
      <span className="sr-only">Loading table…</span>
    </div>
  );
}

export function SkeletonCard() {
  return (
    <div className="rounded-lg border border-border bg-white p-5" role="status" aria-label="Loading">
      <Skeleton className="mb-3 h-4 w-1/3" />
      <Skeleton className="h-7 w-1/4" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Empty state
// ---------------------------------------------------------------------------
export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed border-border bg-white px-6 py-12 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-50 text-navy">
        {icon ?? <Inbox className="h-5 w-5" aria-hidden="true" />}
      </span>
      <p className="font-medium text-navy">{title}</p>
      {description && <p className="max-w-sm text-sm text-slate-500">{description}</p>}
      {action}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Error state (with retry)
// ---------------------------------------------------------------------------
export function ErrorState({
  message,
  onRetry,
  retryable = true,
}: {
  message: string;
  onRetry?: () => void;
  retryable?: boolean;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-danger-50 bg-danger-50 px-6 py-10 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-danger">
        <AlertTriangle className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="font-medium text-danger">Something went wrong</p>
      <p className="max-w-sm text-sm text-danger/90">{message}</p>
      {retryable && onRetry && (
        <Button variant="secondary" size="sm" icon={<RefreshCw className="h-4 w-4" aria-hidden="true" />} onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Unauthorized state
// ---------------------------------------------------------------------------
export function UnauthorizedState({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-lg border border-border bg-white px-6 py-12 text-center"
    >
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-navy-50 text-navy">
        <ShieldAlert className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="font-medium text-navy">You don't have access to this record</p>
      <p className="max-w-sm text-sm text-slate-500">{message}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Offline banner — shown app-wide when the demo connection is set to offline
// ---------------------------------------------------------------------------
export function OfflineBanner({ degraded = false }: { degraded?: boolean }) {
  return (
    <div
      role="status"
      className={cn(
        'flex items-center gap-2 border-b px-4 py-2 text-sm',
        degraded ? 'border-warning-50 bg-warning-50 text-warning' : 'border-danger-50 bg-danger-50 text-danger',
      )}
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      {degraded
        ? 'Connection to the verification service is unstable. Some actions may need a retry.'
        : 'Pramaan is offline. Showing the last data that was loaded — some actions are unavailable.'}
    </div>
  );
}

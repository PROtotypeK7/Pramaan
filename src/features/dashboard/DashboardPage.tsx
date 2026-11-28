import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ClipboardList, Clock, Plus } from 'lucide-react';
import { Button, Card, RiskBadge, StatCard, StatusBadge } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonCard, SkeletonLines, SkeletonTable } from '../../components/ui/states';
import { DataTable } from '../../components/ui/DataTable';
import type { DataTableColumn } from '../../components/ui/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import type { Case } from '../../types';
import { documentTypeLabel, formatRelativeTime } from '../../utils/formatters';
import { TrendChart } from './TrendChart';

const queueColumns: DataTableColumn<Case>[] = [
  { key: 'id', header: 'Case ID', isCardTitle: true, render: (c) => <span className="font-medium text-navy">{c.id}</span> },
  { key: 'documentType', header: 'Document', render: (c) => documentTypeLabel(c.documentType) },
  { key: 'checkpoint', header: 'Location', render: (c) => c.checkpoint },
  { key: 'riskLevel', header: 'Risk', render: (c) => <RiskBadge level={c.riskLevel} /> },
  { key: 'assignedOfficer', header: 'Assigned to', render: (c) => c.assignedOfficer?.name ?? 'Unassigned' },
  { key: 'updatedAt', header: 'Last updated', render: (c) => formatRelativeTime(c.updatedAt) },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const summary = useAsync(() => casesApi.getDashboardSummary(), []);
  const trend = useAsync(() => casesApi.getCaseVolumeTrend(14), []);
  const queue = useAsync(
    () => casesApi.listCases({ filters: { status: ['needs_review', 'escalated'] }, sortKey: 'riskScore', sortDirection: 'desc', pageSize: 6 }),
    [],
  );
  const assignedToMe = useAsync(() => casesApi.getAssignedToMe(5), []);
  const activity = useAsync(() => casesApi.getRecentActivity(6), []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Overview of screenings across your checkpoint.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button icon={<Plus className="h-4 w-4" aria-hidden="true" />} onClick={() => navigate('/cases/new')}>
            Start new screening
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summary.isLoading && Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        {summary.error && (
          <div className="sm:col-span-2 lg:col-span-4">
            <ErrorState message={summary.error.message} onRetry={summary.reload} />
          </div>
        )}
        {summary.data && (
          <>
            <StatCard label="Cases awaiting review" value={String(summary.data.awaitingReview)} icon={<ClipboardList className="h-5 w-5" aria-hidden="true" />} tone="navy" />
            <StatCard label="High-risk cases" value={String(summary.data.highRisk)} icon={<AlertTriangle className="h-5 w-5" aria-hidden="true" />} tone="danger" />
            <StatCard label="Cleared today" value={String(summary.data.clearedToday)} icon={<CheckCircle2 className="h-5 w-5" aria-hidden="true" />} tone="success" />
            <StatCard
              label="Average review time"
              value={summary.data.averageReviewTimeMinutes > 0 ? `30 sec` : '—'}
              icon={<Clock className="h-5 w-5" aria-hidden="true" />}
              tone="action"
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Priority queue */}
          <Card padded={false} className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold text-navy">Priority review queue</h2>
              <Link to="/cases" className="text-sm font-medium text-action-600 hover:underline">
                View all cases
              </Link>
            </div>
            {queue.isLoading && <SkeletonTable rows={4} />}
            {queue.error && <ErrorState message={queue.error.message} onRetry={queue.reload} />}
            {queue.data && queue.data.items.length === 0 && (
              <EmptyState title="Queue is clear" description="No cases are currently awaiting priority review." />
            )}
            {queue.data && queue.data.items.length > 0 && (
              <DataTable
                columns={queueColumns}
                rows={queue.data.items}
                getRowId={(c) => c.id}
                caption="Priority review queue"
                onRowClick={(c) => navigate(`/cases/${c.id}`)}
              />
            )}
          </Card>

          {/* Trend chart */}
          <Card>
            <h2 className="mb-1 font-semibold text-navy">Case volume &amp; risk distribution</h2>
            <p className="mb-4 text-sm text-slate-500">Screenings started over the last 14 days.</p>
            {trend.isLoading && <SkeletonLines count={4} />}
            {trend.error && <ErrorState message={trend.error.message} onRetry={trend.reload} />}
            {trend.data && <TrendChart points={trend.data} />}
          </Card>
        </div>

        <div className="space-y-6">
          {/* My assigned cases */}
          <Card>
            <h2 className="mb-4 font-semibold text-navy">My assigned cases</h2>
            {assignedToMe.isLoading && <SkeletonLines count={4} />}
            {assignedToMe.error && <ErrorState message={assignedToMe.error.message} onRetry={assignedToMe.reload} />}
            {assignedToMe.data && assignedToMe.data.length === 0 && (
              <EmptyState title="Nothing assigned to you" description="Cases assigned to you will appear here." />
            )}
            {assignedToMe.data && assignedToMe.data.length > 0 && (
              <ul className="space-y-3">
                {assignedToMe.data.map((c) => (
                  <li key={c.id}>
                    <Link
                      to={`/cases/${c.id}`}
                      className="flex items-center justify-between gap-2 rounded-md border border-border p-3 text-sm hover:bg-navy-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                    >
                      <span>
                        <span className="block font-medium text-navy">{c.id}</span>
                        <span className="block text-xs text-slate-500">{c.checkpoint}</span>
                      </span>
                      <StatusBadge status={c.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Recent activity */}
          <Card>
            <h2 className="mb-4 font-semibold text-navy">Recent activity</h2>
            {activity.isLoading && <SkeletonLines count={5} />}
            {activity.error && <ErrorState message={activity.error.message} onRetry={activity.reload} />}
            {activity.data && activity.data.length === 0 && <EmptyState title="No recent activity" />}
            {activity.data && activity.data.length > 0 && (
              <ol className="space-y-4 border-l border-border pl-4">
                {activity.data.map((event) => (
                  <li key={event.id} className="relative">
                    <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-action" aria-hidden="true" />
                    <p className="text-sm text-slate-700">{event.description}</p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {event.caseId} · {formatRelativeTime(event.timestamp)}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

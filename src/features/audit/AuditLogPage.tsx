import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { Card } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonTable } from '../../components/ui/states';
import { Pagination } from '../../components/ui/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { auditApi } from '../../services/api/auditApi';
import { formatDateTime } from '../../utils/formatters';

const PAGE_SIZE = 15;

export function AuditLogPage() {
  const [caseIdFilter, setCaseIdFilter] = useState('');
  const [appliedFilter, setAppliedFilter] = useState('');
  const [page, setPage] = useState(1);

  const list = useAsync(
    () => auditApi.listAuditEvents({ caseId: appliedFilter || undefined, page, pageSize: PAGE_SIZE }),
    [appliedFilter, page],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy">Audit log</h1>
          <p className="mt-1 text-sm text-slate-500">Every automated and officer action, across all cases, in one place.</p>
        </div>
      </div>

      <Card>
        <label htmlFor="audit-case-filter" className="sr-only">
          Filter by case ID
        </label>
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            id="audit-case-filter"
            type="search"
            value={caseIdFilter}
            onChange={(e) => setCaseIdFilter(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setAppliedFilter(caseIdFilter.trim());
                setPage(1);
              }
            }}
            placeholder="Filter by exact case ID"
            className="h-10 w-full rounded-md border border-border bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
          />
        </div>
        {appliedFilter && (
          <button
            type="button"
            onClick={() => {
              setAppliedFilter('');
              setCaseIdFilter('');
              setPage(1);
            }}
            className="mt-2 text-xs font-medium text-action-600 hover:underline"
          >
            Clear filter
          </button>
        )}
      </Card>

      <Card padded={false} className="p-5">
        {list.isLoading && <SkeletonTable rows={6} />}
        {list.error && <ErrorState message={list.error.message} onRetry={list.reload} />}
        {list.data && list.data.items.length === 0 && <EmptyState title="No audit events found" description="Try a different case ID." />}
        {list.data && list.data.items.length > 0 && (
          <div className="space-y-4">
            <ul className="divide-y divide-border">
              {list.data.items.map((event) => (
                <li key={event.id} className="py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Link to={`/cases/${event.caseId}`} className="text-sm font-medium text-action-600 hover:underline">
                      {event.caseId}
                    </Link>
                    <span className="text-xs text-slate-400">{formatDateTime(event.timestamp)}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-slate-700">{event.description}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {typeof event.actor === 'string' ? 'System' : event.actor.name} · {event.type.replace(/_/g, ' ')}
                  </p>
                </li>
              ))}
            </ul>
            <Pagination page={list.data.page} totalPages={list.data.totalPages} onPageChange={setPage} />
          </div>
        )}
      </Card>
    </div>
  );
}

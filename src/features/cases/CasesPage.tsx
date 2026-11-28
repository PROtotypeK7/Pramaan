import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Users, X } from 'lucide-react';
import { Button, Card, DocumentTypeTag, RiskBadge, StatusBadge } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonTable } from '../../components/ui/states';
import { DataTable, Pagination } from '../../components/ui/DataTable';
import type { DataTableColumn } from '../../components/ui/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import type { Case, CaseStatus, DocumentType, RiskLevel } from '../../types';
import { documentTypeLabel, formatRelativeTime, riskLabel, statusLabel } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const riskLevels: RiskLevel[] = ['low', 'medium', 'high'];
const statuses: CaseStatus[] = ['new', 'in_analysis', 'needs_review', 'cleared', 'escalated', 'closed'];
const documentTypes: DocumentType[] = ['passport', 'national_id', 'drivers_license', 'visa', 'residence_permit'];
const PAGE_SIZE = 10;

function toList(param: string | null): string[] {
  return param ? param.split(',').filter(Boolean) : [];
}

function ChipToggle<T extends string>({
  value,
  label,
  active,
  onToggle,
}: {
  value: T;
  label: string;
  active: boolean;
  onToggle: (value: T) => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onToggle(value)}
      className={cn(
        'rounded-full border px-3 py-1.5 text-xs font-medium transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action',
        active ? 'border-action bg-action-50 text-action-600' : 'border-border bg-white text-slate-600 hover:bg-navy-50',
      )}
    >
      {label}
    </button>
  );
}

const columns: DataTableColumn<Case>[] = [
  { key: 'id', header: 'Case ID', isCardTitle: true, sortable: true, render: (c) => <span className="font-medium text-navy">{c.id}</span> },
  { key: 'documentType', header: 'Document', render: (c) => <DocumentTypeTag type={c.documentType} /> },
  { key: 'checkpoint', header: 'Location', sortable: true, render: (c) => c.checkpoint },
  { key: 'riskLevel', header: 'Risk', sortable: true, render: (c) => <RiskBadge level={c.riskLevel} /> },
  { key: 'status', header: 'Status', sortable: true, render: (c) => <StatusBadge status={c.status} /> },
  { key: 'assignedOfficer', header: 'Assigned to', render: (c) => c.assignedOfficer?.name ?? 'Unassigned' },
  { key: 'updatedAt', header: 'Last updated', sortable: true, render: (c) => formatRelativeTime(c.updatedAt) },
];

export function CasesPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [queryInput, setQueryInput] = useState(params.get('query') ?? '');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);

  useEffect(() => setQueryInput(params.get('query') ?? ''), [params]);

  const filters = useMemo(
    () => ({
      query: params.get('query') ?? undefined,
      riskLevel: toList(params.get('risk')) as RiskLevel[],
      status: toList(params.get('status')) as CaseStatus[],
      documentType: toList(params.get('docType')) as DocumentType[],
      checkpoint: toList(params.get('checkpoint')),
      dateFrom: params.get('from') ?? undefined,
      dateTo: params.get('to') ?? undefined,
    }),
    [params],
  );
  const page = Number(params.get('page') ?? '1');
  const sortKey = params.get('sortKey') ?? 'updatedAt';
  const sortDirection = (params.get('sortDir') as 'asc' | 'desc' | null) ?? 'desc';

  const { data: checkpoints } = useAsync(() => casesApi.listCheckpoints(), []);
  const list = useAsync(
    () => casesApi.listCases({ filters, page, pageSize: PAGE_SIZE, sortKey, sortDirection }),
    [JSON.stringify(filters), page, sortKey, sortDirection],
  );

  function updateParams(mutator: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(params);
    mutator(next);
    next.set('page', '1');
    setParams(next, { replace: true });
  }

  function toggleListParam(key: 'risk' | 'status' | 'docType', value: string) {
    updateParams((next) => {
      const current = toList(next.get(key));
      const updated = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
      if (updated.length > 0) next.set(key, updated.join(','));
      else next.delete(key);
    });
  }

  function onSearchSubmit() {
    updateParams((next) => {
      if (queryInput.trim()) next.set('query', queryInput.trim());
      else next.delete('query');
    });
  }

  function onSortChange(key: string) {
    const next = new URLSearchParams(params);
    if (sortKey === key) next.set('sortDir', sortDirection === 'asc' ? 'desc' : 'asc');
    else {
      next.set('sortKey', key);
      next.set('sortDir', 'desc');
    }
    setParams(next, { replace: true });
  }

  function clearAllFilters() {
    setParams(new URLSearchParams(), { replace: true });
    setQueryInput('');
  }

  const activeFilterCount =
    filters.riskLevel.length + filters.status.length + filters.documentType.length + filters.checkpoint.length + (filters.query ? 1 : 0);

  async function assignSelectedToMe() {
    setBulkMessage(null);
    const ids = Array.from(selectedIds);
    for (const id of ids) {
      // eslint-disable-next-line no-await-in-loop
      await casesApi.assignCase(id, 'off-00');
    }
    setBulkMessage(`Assigned ${ids.length} case${ids.length === 1 ? '' : 's'} to you (demo action, local only).`);
    setSelectedIds(new Set());
    list.reload();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy">Case queue</h1>
          <p className="mt-1 text-sm text-slate-500">Search, filter and triage document screenings.</p>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <label htmlFor="case-query" className="sr-only">
                Search cases
              </label>
              <input
                id="case-query"
                type="search"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && onSearchSubmit()}
                placeholder="Search by case ID, initials or checkpoint"
                className="h-11 w-full rounded-md border border-border bg-white pl-9 pr-3 text-sm text-navy placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              />
            </div>
            <Button variant="secondary" onClick={onSearchSubmit}>
              Search
            </Button>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-normal text-slate-400">Risk level</p>
            <div className="flex flex-wrap gap-2">
              {riskLevels.map((level) => (
                <ChipToggle key={level} value={level} label={riskLabel(level)} active={filters.riskLevel.includes(level)} onToggle={(v) => toggleListParam('risk', v)} />
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-normal text-slate-400">Status</p>
            <div className="flex flex-wrap gap-2">
              {statuses.map((status) => (
                <ChipToggle key={status} value={status} label={statusLabel(status)} active={filters.status.includes(status)} onToggle={(v) => toggleListParam('status', v)} />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="docType-filter" className="mb-1.5 block text-xs font-medium uppercase tracking-normal text-slate-400">
                Document type
              </label>
              <select
                id="docType-filter"
                value={filters.documentType[0] ?? ''}
                onChange={(e) => updateParams((next) => (e.target.value ? next.set('docType', e.target.value) : next.delete('docType')))}
                className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              >
                <option value="">All document types</option>
                {documentTypes.map((type) => (
                  <option key={type} value={type}>
                    {documentTypeLabel(type)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="checkpoint-filter" className="mb-1.5 block text-xs font-medium uppercase tracking-normal text-slate-400">
                Checkpoint / location
              </label>
              <select
                id="checkpoint-filter"
                value={filters.checkpoint[0] ?? ''}
                onChange={(e) => updateParams((next) => (e.target.value ? next.set('checkpoint', e.target.value) : next.delete('checkpoint')))}
                className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              >
                <option value="">All checkpoints</option>
                {(checkpoints ?? []).map((cp) => (
                  <option key={cp} value={cp}>
                    {cp}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <p className="mb-1.5 text-xs font-medium uppercase tracking-normal text-slate-400">Date range</p>
              <div className="flex items-center gap-2">
                <label htmlFor="date-from" className="sr-only">
                  From date
                </label>
                <input
                  id="date-from"
                  type="date"
                  value={params.get('from') ?? ''}
                  onChange={(e) => updateParams((next) => (e.target.value ? next.set('from', e.target.value) : next.delete('from')))}
                  className="h-10 w-full rounded-md border border-border bg-white px-2 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                />
                <label htmlFor="date-to" className="sr-only">
                  To date
                </label>
                <input
                  id="date-to"
                  type="date"
                  value={params.get('to') ?? ''}
                  onChange={(e) => updateParams((next) => (e.target.value ? next.set('to', e.target.value) : next.delete('to')))}
                  className="h-10 w-full rounded-md border border-border bg-white px-2 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                />
              </div>
            </div>
          </div>

          {activeFilterCount > 0 && (
            <div className="flex items-center justify-between border-t border-border pt-3">
              <p className="text-xs text-slate-500">
                {activeFilterCount} filter{activeFilterCount === 1 ? '' : 's'} applied
              </p>
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-action-600 hover:underline"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                Clear all filters
              </button>
            </div>
          )}
        </div>
      </Card>

      {selectedIds.size > 0 && (
        <div className="flex items-center justify-between rounded-md border border-action-50 bg-action-50 px-4 py-3">
          <p className="text-sm font-medium text-action-600">{selectedIds.size} selected</p>
          <div className="flex items-center gap-3">
            <Button size="sm" variant="secondary" icon={<Users className="h-4 w-4" aria-hidden="true" />} onClick={assignSelectedToMe}>
              Assign selected to me
            </Button>
            <button type="button" onClick={() => setSelectedIds(new Set())} className="text-xs font-medium text-slate-500 hover:text-navy">
              Clear selection
            </button>
          </div>
        </div>
      )}
      {bulkMessage && (
        <p role="status" className="rounded-md bg-success-50 px-3 py-2 text-sm text-success">
          {bulkMessage}
        </p>
      )}

      <Card padded={false} className="p-5">
        {list.isLoading && <SkeletonTable rows={6} />}
        {list.error && <ErrorState message={list.error.message} onRetry={list.reload} />}
        {list.data && list.data.items.length === 0 && (
          <EmptyState
            title="No cases match these filters"
            description="Try removing a filter or searching a different term."
            action={
              activeFilterCount > 0 ? (
                <Button variant="secondary" size="sm" onClick={clearAllFilters}>
                  Clear all filters
                </Button>
              ) : undefined
            }
          />
        )}
        {list.data && list.data.items.length > 0 && (
          <div className="space-y-4">
            <DataTable
              columns={columns}
              rows={list.data.items}
              getRowId={(c) => c.id}
              caption="Case queue"
              onRowClick={(c) => navigate(`/cases/${c.id}`)}
              sort={{ key: sortKey, direction: sortDirection }}
              onSortChange={onSortChange}
              selectable
              selectedIds={selectedIds}
              onToggleSelect={(id) =>
                setSelectedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) next.delete(id);
                  else next.add(id);
                  return next;
                })
              }
              onToggleSelectAll={() =>
                setSelectedIds((prev) =>
                  prev.size === list.data!.items.length ? new Set() : new Set(list.data!.items.map((c) => c.id)),
                )
              }
            />
            <Pagination
              page={list.data.page}
              totalPages={list.data.totalPages}
              onPageChange={(nextPage) => {
                const next = new URLSearchParams(params);
                next.set('page', String(nextPage));
                setParams(next);
              }}
            />
          </div>
        )}
      </Card>
    </div>
  );
}

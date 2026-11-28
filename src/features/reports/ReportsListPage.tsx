import { useNavigate } from 'react-router-dom';
import { Card, RiskBadge, StatusBadge } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonTable } from '../../components/ui/states';
import { DataTable } from '../../components/ui/DataTable';
import type { DataTableColumn } from '../../components/ui/DataTable';
import { useAsync } from '../../hooks/useAsync';
import { reportsApi } from '../../services/api/reportsApi';
import type { Case } from '../../types';
import { documentTypeLabel, formatRelativeTime } from '../../utils/formatters';

const columns: DataTableColumn<Case>[] = [
  { key: 'id', header: 'Case ID', isCardTitle: true, render: (c) => <span className="font-medium text-navy">{c.id}</span> },
  { key: 'documentType', header: 'Document', render: (c) => documentTypeLabel(c.documentType) },
  { key: 'checkpoint', header: 'Checkpoint', render: (c) => c.checkpoint },
  { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
  { key: 'riskLevel', header: 'Risk', render: (c) => <RiskBadge level={c.riskLevel} /> },
  { key: 'updatedAt', header: 'Last updated', render: (c) => formatRelativeTime(c.updatedAt) },
];

export function ReportsListPage() {
  const navigate = useNavigate();
  const list = useAsync(() => reportsApi.listReportableCases(), []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy">Evidence reports</h1>
          <p className="mt-1 text-sm text-slate-500">Cases with a generated evidence report available for review.</p>
        </div>
      </div>

      <Card padded={false} className="p-5">
        {list.isLoading && <SkeletonTable rows={5} />}
        {list.error && <ErrorState message={list.error.message} onRetry={list.reload} />}
        {list.data && list.data.length === 0 && (
          <EmptyState title="No reports available yet" description="Reports appear once a case has progressed through the review pipeline." />
        )}
        {list.data && list.data.length > 0 && (
          <DataTable
            columns={columns}
            rows={list.data}
            getRowId={(c) => c.id}
            caption="Cases with evidence reports"
            onRowClick={(c) => navigate(`/reports/${c.id}`)}
          />
        )}
      </Card>
    </div>
  );
}

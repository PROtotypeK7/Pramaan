import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer, ShieldCheck } from 'lucide-react';
import { Button, Card, RiskBadge, StatusBadge } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonLines, UnauthorizedState } from '../../components/ui/states';
import { useAsync } from '../../hooks/useAsync';
import { reportsApi } from '../../services/api/reportsApi';
import { documentTypeLabel, formatDateTime } from '../../utils/formatters';
import type { EvidenceGroupKey } from '../../types';

const groupTitles: Record<EvidenceGroupKey, string> = {
  ocr_validation: 'OCR & document validation',
  pixel_forensics: 'Pixel-level forensics',
  face_comparison: 'Face comparison',
  relationship_indicators: 'Relationship indicators',
};

const actionLabel: Record<string, string> = {
  clear_close: 'Clear and close case',
  escalate: 'Escalate for secondary review',
  request_additional_document: 'Request additional document',
  mark_inconclusive: 'Mark as inconclusive',
};

export function ReportDetailPage() {
  const { caseId = '' } = useParams<{ caseId: string }>();
  const report = useAsync(() => reportsApi.getReportData(caseId), [caseId]);

  if (report.isLoading) {
    return (
      <Card>
        <SkeletonLines count={8} />
      </Card>
    );
  }
  if (report.error?.code === 'unauthorized') return <UnauthorizedState message={report.error.message} />;
  if (report.error) return <ErrorState message={report.error.message} onRetry={report.reload} />;

  const data = report.data;
  if (!data) return null;

  const allEvidence = Object.entries(data.evidenceReport.groups) as [EvidenceGroupKey, typeof data.evidenceReport.groups.ocr_validation][];
  const referenceCode = `${data.case.id}-RPT-${new Date(data.evidenceReport.generatedAt).getTime().toString(36).toUpperCase()}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3 print:hidden">
        <div>
          <Link to={`/cases/${caseId}`} className="mb-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to case {caseId}
          </Link>
          <h1 className="text-xl font-semibold text-navy">Report preview</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button size="sm" icon={<Printer className="h-4 w-4" aria-hidden="true" />} onClick={() => window.print()}>
            Print / save as PDF
          </Button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl rounded-lg border border-border bg-white p-6 sm:p-10 print:border-0 print:p-0 print:shadow-none">
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-normal text-slate-400">Pramaan evidence &amp; decision report</p>
            <h2 className="mt-1 text-lg font-semibold text-navy">{data.case.id}</h2>
            <p className="text-sm text-slate-500">Generated {formatDateTime(data.evidenceReport.generatedAt)}</p>
          </div>
          <div className="text-right">
            <StatusBadge status={data.case.status} />
            <div className="mt-2">
              <RiskBadge level={data.case.riskLevel} />
            </div>
          </div>
        </div>

        <p className="mt-3 rounded-md bg-navy-50 px-3 py-2 text-xs text-navy print:bg-transparent print:px-0">
          Training / demo data. This report reflects a frontend prototype and does not represent a real screening
          outcome.
        </p>

        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-normal text-slate-400">Case summary</h3>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-slate-500">Subject initials</dt>
              <dd className="font-medium text-navy">{data.case.subjectInitials}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Document type</dt>
              <dd className="font-medium text-navy">{documentTypeLabel(data.case.documentType)}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Checkpoint</dt>
              <dd className="font-medium text-navy">{data.case.checkpoint}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Submitted by</dt>
              <dd className="font-medium text-navy">{data.case.submittedBy.name}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Assigned officer</dt>
              <dd className="font-medium text-navy">{data.case.assignedOfficer?.name ?? 'Unassigned'}</dd>
            </div>
            <div>
              <dt className="text-slate-500">Created</dt>
              <dd className="font-medium text-navy">{formatDateTime(data.case.createdAt)}</dd>
            </div>
          </dl>
        </section>

        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-normal text-slate-400">Decision status</h3>
          {data.decision ? (
            <div className="rounded-md border border-border p-3 text-sm">
              <p className="font-medium text-navy">{actionLabel[data.decision.action] ?? data.decision.action}</p>
              <p className="mt-1 text-slate-600">{data.decision.rationale}</p>
              {data.decision.note && <p className="mt-1 text-slate-500">Note: {data.decision.note}</p>}
              <p className="mt-2 text-xs text-slate-400">
                {data.decision.decidedBy.name} · {formatDateTime(data.decision.decidedAt)}
              </p>
            </div>
          ) : (
            <EmptyState title="No decision recorded yet" description="This case is still awaiting officer review." />
          )}
        </section>

        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-normal text-slate-400">Risk assessment</h3>
          <p className="text-2xl font-semibold text-navy">{data.riskAssessment.score} / 100</p>
          <p className="text-sm text-slate-500">{data.riskAssessment.level} risk</p>
          <p className="mt-2 text-sm text-slate-600">{data.riskAssessment.confidenceContext}</p>
        </section>

        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-normal text-slate-400">Evidence list</h3>
          {allEvidence.every(([, items]) => items.length === 0) ? (
            <p className="text-sm text-slate-500">No items were flagged during automated checks.</p>
          ) : (
            <div className="space-y-4">
              {allEvidence.map(([group, items]) =>
                items.length === 0 ? null : (
                  <div key={group}>
                    <p className="text-sm font-medium text-navy">{groupTitles[group]}</p>
                    <ul className="mt-1 space-y-2">
                      {items.map((item) => (
                        <li key={item.id} className="rounded-md border border-border p-3 text-sm">
                          <p className="font-medium text-navy">{item.title}</p>
                          <p className="mt-0.5 text-slate-600">{item.whatIsSuspicious}</p>
                          <p className="mt-0.5 text-xs text-slate-500">Where: {item.whereItIsSuspicious}</p>
                          <p className="mt-0.5 text-xs text-slate-500">Why flagged: {item.whyFlagged}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ),
              )}
            </div>
          )}
        </section>

        <section className="mt-6">
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-normal text-slate-400">Audit timestamps</h3>
          <ul className="space-y-1.5 text-sm">
            {data.auditEvents.slice(0, 12).map((event) => (
              <li key={event.id} className="flex justify-between gap-3 border-b border-border py-1.5 last:border-b-0">
                <span className="text-slate-600">{event.description}</span>
                <span className="shrink-0 text-xs text-slate-400">{formatDateTime(event.timestamp)}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-6 border-t border-border pt-4">
          <h3 className="mb-2 flex items-center gap-1.5 text-sm font-semibold uppercase tracking-normal text-slate-400">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Report integrity
          </h3>
          <p className="text-xs text-slate-500">Reference: {referenceCode}</p>
          <p className="text-xs text-slate-500">Generated: {formatDateTime(data.evidenceReport.generatedAt)}</p>
          <p className="mt-1 text-xs text-slate-400">
            Demo integrity marker only — not a cryptographic signature. A production build would sign this report and
            record the signature in the audit trail.
          </p>
        </section>
      </div>
    </div>
  );
}

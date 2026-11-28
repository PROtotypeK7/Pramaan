import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Download, HelpCircle, XCircle } from 'lucide-react';
import { Card, RiskBadge, Tooltip } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonLines, UnauthorizedState } from '../../components/ui/states';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import { evidenceApi } from '../../services/api/evidenceApi';
import { reviewApi } from '../../services/api/reviewApi';
import { FindingCard } from '../../components/domain/FindingCard';
import { DocumentSchematic } from '../../components/domain/DocumentSchematic';
import type { SchematicHighlight } from '../../components/domain/DocumentSchematic';
import { buildDisplayFindings } from '../review/findings';
import type { EvidenceGroupKey, EvidenceItem } from '../../types';
import { cn } from '../../utils/cn';

const groupTitles: Record<EvidenceGroupKey, string> = {
  ocr_validation: 'OCR & document validation',
  pixel_forensics: 'Pixel-level forensics',
  face_comparison: 'Face comparison',
  relationship_indicators: 'Relationship indicators',
};

const groupOrder: EvidenceGroupKey[] = ['ocr_validation', 'pixel_forensics', 'face_comparison', 'relationship_indicators'];

function toCardData(item: EvidenceItem) {
  return {
    id: item.id,
    title: item.title,
    severity: item.severity,
    confidence: item.confidence,
    regionOrField: item.whereItIsSuspicious,
    summary: item.whatIsSuspicious,
    whyFlagged: item.whyFlagged,
    evidence: item.whatSupportsAlert,
  };
}

const integrityMeta = {
  consistent: { icon: CheckCircle2, classes: 'text-success' },
  inconsistent: { icon: XCircle, classes: 'text-danger' },
  not_available: { icon: HelpCircle, classes: 'text-slate-400' },
};

export function EvidencePage() {
  const { caseId = '' } = useParams<{ caseId: string }>();
  const access = useAsync(() => casesApi.getCase(caseId), [caseId]);
  const evidence = useAsync(() => evidenceApi.getEvidenceReport(caseId), [caseId]);
  const bundle = useAsync(() => reviewApi.getReviewBundle(caseId), [caseId]);

  if (access.isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonLines count={2} />
        <Card>
          <SkeletonLines count={6} />
        </Card>
      </div>
    );
  }
  if (access.error?.code === 'unauthorized') return <UnauthorizedState message={access.error.message} />;
  if (access.error) return <ErrorState message={access.error.message} onRetry={access.reload} />;

  const caseRecord = access.data;
  if (!caseRecord) return null;

  const findings = bundle.data ? buildDisplayFindings(bundle.data) : [];
  const highlights: SchematicHighlight[] = findings
    .filter((f) => f.affectedRegion)
    .map((f) => ({ id: f.id, box: f.affectedRegion!, severity: f.severity, label: f.title }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to={`/cases/${caseId}`} className="mb-1 inline-flex items-center gap-1 text-xs text-slate-500 hover:text-navy">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to case {caseId}
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold text-navy">Evidence report</h1>
            <RiskBadge level={caseRecord.riskLevel} />
          </div>
        </div>
      </div>

      {evidence.isLoading && (
        <Card>
          <SkeletonLines count={6} />
        </Card>
      )}
      {evidence.error && <ErrorState message={evidence.error.message} onRetry={evidence.reload} />}

      {evidence.data && (
        <>
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="mb-1 font-semibold text-navy">Summary</h2>
                <p className="max-w-2xl text-sm text-slate-600">{evidence.data.summary}</p>
              </div>
              <div className="flex items-center gap-2">
                <Tooltip label="Export will be available once this prototype is connected to a real reporting backend.">
                  <span
                    aria-disabled="true"
                    className="inline-flex cursor-not-allowed items-center gap-2 rounded-md border border-border bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-400"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Export report (disabled in demo)
                  </span>
                </Tooltip>
              </div>
            </div>
            <Link to={`/reports/${caseId}`} className="mt-3 inline-block text-sm font-medium text-action-600 hover:underline">
              Open printable report preview
            </Link>
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold text-navy">Suspicious region heatmap</h2>
            <p className="mb-4 text-sm text-slate-500">
              A static overlay showing where automated checks flagged something on the document image.
            </p>
            {bundle.data ? (
              <div className="max-w-md">
                <DocumentSchematic
                  title={caseId}
                  sideLabel="Front"
                  documentType={caseRecord.documentType}
                  highlights={highlights}
                  showHighlights
                />
              </div>
            ) : (
              <SkeletonLines count={3} />
            )}
          </Card>

          {groupOrder.map((groupKey) => {
            const items = evidence.data!.groups[groupKey];
            return (
              <Card key={groupKey}>
                <h2 className="mb-3 font-semibold text-navy">{groupTitles[groupKey]}</h2>
                {items.length === 0 ? (
                  <p className="text-sm text-slate-500">No items were flagged in this category.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    {items.map((item) => (
                      <FindingCard key={item.id} finding={toCardData(item)} />
                    ))}
                  </div>
                )}
                {groupKey === 'relationship_indicators' && items.length > 0 && (
                  <p className="mt-3 rounded-md bg-navy-50 p-3 text-xs leading-relaxed text-navy">
                    Relationship indicators require officer verification and do not establish identity or wrongdoing.
                  </p>
                )}
              </Card>
            );
          })}

          <Card>
            <h2 className="mb-3 font-semibold text-navy">Document integrity checks</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {evidence.data.integrityChecks.map((check) => {
                const meta = integrityMeta[check.result];
                const Icon = meta.icon;
                return (
                  <div key={check.id} className="rounded-md border border-border p-3">
                    <div className="flex items-center gap-2">
                      <Icon className={cn('h-4 w-4', meta.classes)} aria-hidden="true" />
                      <p className="text-sm font-medium text-navy">{check.label}</p>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{check.detail}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          {bundle.data && (
            <Card>
              <h2 className="mb-3 font-semibold text-navy">Capture metadata</h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {bundle.data.document.sides.map((side) => (
                  <div key={side.id} className="rounded-md border border-border p-3 text-sm">
                    <p className="font-medium text-navy capitalize">{side.label.replace('_', ' ')}</p>
                    <p className="text-slate-500">Capture quality: {side.captureQuality}</p>
                    <p className="text-slate-500">
                      Dimensions: {side.width}×{side.height}px
                    </p>
                  </div>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-400">
                Metadata shown reflects the demo capture record. No EXIF or embedded file metadata is extracted in this
                prototype.
              </p>
            </Card>
          )}

          <Card>
            <h2 className="mb-3 font-semibold text-navy">Field format comparison</h2>
            {evidence.data.fieldComparisons.length === 0 ? (
              <EmptyState title="No extracted fields yet" description="Field comparison will appear once OCR has run." />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {evidence.data.fieldComparisons.map((entry) => (
                  <div key={entry.id} className={cn('rounded-md border p-3', entry.isConsistent ? 'border-border' : 'border-warning-50 bg-warning-50')}>
                    <p className="text-xs text-slate-500">{entry.fieldLabel}</p>
                    <p className="text-sm font-medium text-navy">{entry.extractedValue || '—'}</p>
                    <p className="mt-1 text-xs text-slate-500">Expected: {entry.expectedFormat}</p>
                    <p className={cn('mt-1 text-xs font-medium', entry.isConsistent ? 'text-success' : 'text-warning')}>
                      {entry.isConsistent ? 'Consistent' : 'Inconsistent'}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Card, RiskBadge, StatusBadge } from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonLines, UnauthorizedState } from '../../components/ui/states';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import { reviewApi } from '../../services/api/reviewApi';
import { DocumentPreviewPanel } from './DocumentPreviewPanel';
import { ExtractedFieldsPanel } from './ExtractedFieldsPanel';
import { RiskAndDecisionPanel } from './RiskAndDecisionPanel';
import { PipelineStatus } from './PipelineStatus';
import { buildDisplayFindings } from './findings';
import { FindingCard } from '../../components/domain/FindingCard';
import type { SchematicHighlight } from '../../components/domain/DocumentSchematic';

export function ReviewPage() {
  const { caseId = '' } = useParams<{ caseId: string }>();
  const access = useAsync(() => casesApi.getCase(caseId), [caseId]);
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

  if (access.error?.code === 'unauthorized') {
    return <UnauthorizedState message={access.error.message} />;
  }

  if (access.error) {
    return <ErrorState message={access.error.message} onRetry={access.reload} />;
  }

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
            <h1 className="text-xl font-semibold text-navy">Review workspace</h1>
            <StatusBadge status={caseRecord.status} />
            <RiskBadge level={caseRecord.riskLevel} />
          </div>
        </div>
      </div>

      <Card>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-normal text-slate-400">Review pipeline</h2>
        {bundle.isLoading && <SkeletonLines count={2} />}
        {bundle.data && <PipelineStatus stages={bundle.data.pipeline} />}
      </Card>

      {bundle.error && <ErrorState message={bundle.error.message} onRetry={bundle.reload} />}

      {bundle.isLoading && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Card key={i}>
              <SkeletonLines count={6} />
            </Card>
          ))}
        </div>
      )}

      {bundle.data && (
        <>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card>
              <DocumentPreviewPanel
                document={bundle.data.document}
                documentType={caseRecord.documentType}
                highlights={highlights}
                caseId={caseId}
              />
            </Card>
            <Card>
              <ExtractedFieldsPanel fields={bundle.data.extractedFields} checks={bundle.data.validationChecks} />
            </Card>
            <RiskAndDecisionPanel
              caseId={caseId}
              riskAssessment={bundle.data.riskAssessment}
              decision={bundle.data.decision}
              status={caseRecord.status}
              onDecisionSubmitted={() => {
                access.reload();
                bundle.reload();
              }}
            />
          </div>

          <div>
            <h2 className="mb-4 font-semibold text-navy">Findings</h2>
            {findings.length === 0 ? (
              <EmptyState title="No findings were raised" description="All automated checks were consistent with a genuine document." />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {findings.map((finding) => (
                  <FindingCard
                    key={finding.id}
                    finding={{
                      id: finding.id,
                      title: finding.title,
                      severity: finding.severity,
                      confidence: finding.confidence,
                      regionOrField: finding.regionOrField,
                      summary: finding.summary,
                      whyFlagged: finding.whyFlagged,
                      evidence: finding.supportingEvidence,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

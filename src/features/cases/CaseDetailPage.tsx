import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ClipboardEdit,
  FileCheck2,
  FileSearch,
  FileText,
  Save,
  ScrollText,
  ShieldQuestion,
  UserPlus,
} from 'lucide-react';
import {
  Button,
  Card,
  ConfidenceBadge,
  DocumentTypeTag,
  RiskBadge,
  StatusBadge,
} from '../../components/ui/primitives';
import { EmptyState, ErrorState, SkeletonLines, UnauthorizedState } from '../../components/ui/states';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import { reviewApi } from '../../services/api/reviewApi';
import { auditApi } from '../../services/api/auditApi';
import { formatDateTime, formatRelativeTime } from '../../utils/formatters';
import { RelationshipGraph } from './RelationshipGraph';
import { PipelineStatus } from '../review/PipelineStatus';
import { DocumentSchematic } from '../../components/domain/DocumentSchematic';

type TabKey = 'overview' | 'document' | 'identity' | 'evidence' | 'report' | 'audit';

const tabs: { key: TabKey; label: string; icon: typeof FileSearch }[] = [
  { key: 'overview', label: 'Overview', icon: FileSearch },
  { key: 'document', label: 'Document review', icon: FileCheck2 },
  { key: 'identity', label: 'Identity checks', icon: ShieldQuestion },
  { key: 'evidence', label: 'Evidence', icon: FileText },
  { key: 'report', label: 'Report', icon: ClipboardEdit },
  { key: 'audit', label: 'Audit trail', icon: ScrollText },
];

export function CaseDetailPage() {
  const { caseId = '' } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const summary = useAsync(() => casesApi.getCase(caseId), [caseId]);
  const bundle = useAsync(() => reviewApi.getReviewBundle(caseId), [caseId]);
  const auditLog = useAsync(() => auditApi.listAuditEvents({ caseId, pageSize: 50 }), [caseId]);

  async function handleAssignToMe() {
    const result = await casesApi.assignCase(caseId, 'off-00');
    if (result.status === 'success') {
      setActionMessage('Assigned to you (demo action, local only).');
      summary.reload();
      auditLog.reload();
    }
  }

  async function handleSaveDraft() {
    const result = await casesApi.saveDraft(caseId);
    if (result.status === 'success') {
      setActionMessage('Progress saved as a draft (demo action, local only).');
      summary.reload();
      auditLog.reload();
    }
  }

  async function handleBeginReview() {
    await casesApi.beginReview(caseId);
    navigate(`/review/${caseId}`);
  }

  async function submitNote(e: FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    const result = await casesApi.addCaseNote(caseId, noteText);
    if (result.status === 'success') {
      setNoteText('');
      setNoteOpen(false);
      setActionMessage('Note added (demo action, local only).');
      auditLog.reload();
    }
  }

  if (summary.isLoading) {
    return (
      <div className="space-y-4">
        <SkeletonLines count={2} />
        <Card>
          <SkeletonLines count={5} />
        </Card>
      </div>
    );
  }

  if (summary.error?.code === 'unauthorized') {
    return <UnauthorizedState message={summary.error.message} />;
  }

  if (summary.error) {
    return <ErrorState message={summary.error.message} onRetry={summary.reload} />;
  }

  const caseRecord = summary.data;
  if (!caseRecord) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs text-slate-400">
            <Link to="/cases" className="hover:underline">
              Case queue
            </Link>{' '}
            / {caseRecord.id}
          </p>
          <h1 className="mt-1 text-xl font-semibold text-navy">{caseRecord.id}</h1>
        </div>
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={caseRecord.status} />
          <RiskBadge level={caseRecord.riskLevel} />
          <DocumentTypeTag type={caseRecord.documentType} />
        </div>

        <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          <div>
            <dt className="text-xs text-slate-500">Subject initials</dt>
            <dd className="mt-0.5 text-sm font-medium text-navy">{caseRecord.subjectInitials}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Checkpoint</dt>
            <dd className="mt-0.5 text-sm font-medium text-navy">{caseRecord.checkpoint}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Assigned officer</dt>
            <dd className="mt-0.5 text-sm font-medium text-navy">{caseRecord.assignedOfficer?.name ?? 'Unassigned'}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Created</dt>
            <dd className="mt-0.5 text-sm font-medium text-navy">{formatDateTime(caseRecord.createdAt)}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Last updated</dt>
            <dd className="mt-0.5 text-sm font-medium text-navy">{formatRelativeTime(caseRecord.updatedAt)}</dd>
          </div>
        </dl>

        <div className="mt-5 flex flex-wrap gap-3 border-t border-border pt-4">
          <Button variant="secondary" size="sm" icon={<UserPlus className="h-4 w-4" aria-hidden="true" />} onClick={handleAssignToMe}>
            Assign to me
          </Button>
          <Button variant="secondary" size="sm" icon={<ClipboardEdit className="h-4 w-4" aria-hidden="true" />} onClick={() => setNoteOpen((v) => !v)}>
            Add note
          </Button>
          <Button variant="secondary" size="sm" icon={<Save className="h-4 w-4" aria-hidden="true" />} onClick={handleSaveDraft}>
            Save as draft
          </Button>
          <Button size="sm" icon={<FileCheck2 className="h-4 w-4" aria-hidden="true" />} onClick={handleBeginReview} className="ml-auto">
            {caseRecord.status === 'new' ? 'Begin review' : 'Continue review'}
          </Button>
        </div>

        {noteOpen && (
          <form onSubmit={submitNote} className="mt-4 border-t border-border pt-4">
            <label htmlFor="case-note" className="mb-1.5 block text-sm font-medium text-navy">
              Add a note to this case
            </label>
            <textarea
              id="case-note"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              rows={3}
              className="w-full rounded-md border border-border p-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              placeholder="e.g. Subject provided a supporting utility bill for address verification."
            />
            <div className="mt-2 flex justify-end gap-2">
              <Button type="button" variant="ghost" size="sm" onClick={() => setNoteOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={!noteText.trim()}>
                Save note
              </Button>
            </div>
          </form>
        )}

        {actionMessage && (
          <p role="status" className="mt-4 rounded-md bg-success-50 px-3 py-2 text-sm text-success">
            {actionMessage}
          </p>
        )}
      </Card>

      <div>
        <div role="tablist" aria-label="Case sections" className="flex gap-1 overflow-x-auto border-b border-border">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`flex shrink-0 items-center gap-1.5 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action ${
                activeTab === tab.key ? 'border-action text-action-600' : 'border-transparent text-slate-500 hover:text-navy'
              }`}
            >
              <tab.icon className="h-4 w-4" aria-hidden="true" />
              {tab.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="pt-5">
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <Card className="lg:col-span-2">
                <h2 className="mb-4 font-semibold text-navy">Review timeline</h2>
                {auditLog.isLoading && <SkeletonLines count={4} />}
                {auditLog.error && <ErrorState message={auditLog.error.message} onRetry={auditLog.reload} />}
                {auditLog.data && auditLog.data.items.length > 0 && (
                  <ol className="space-y-4 border-l border-border pl-4">
                    {auditLog.data.items.map((event) => (
                      <li key={event.id} className="relative">
                        <span className="absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 border-white bg-action" aria-hidden="true" />
                        <p className="text-sm text-slate-700">{event.description}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {typeof event.actor === 'string' ? 'System' : event.actor.name} · {formatDateTime(event.timestamp)}
                        </p>
                      </li>
                    ))}
                  </ol>
                )}
              </Card>
              <Card>
                <h2 className="mb-3 font-semibold text-navy">Risk summary</h2>
                {bundle.isLoading && <SkeletonLines count={3} />}
                {bundle.data && (
                  <>
                    <p className="text-3xl font-semibold text-navy">{bundle.data.riskAssessment.score}</p>
                    <p className="text-sm text-slate-500">out of 100 · {bundle.data.riskAssessment.reasons.length} flagged indicator(s)</p>
                    <p className="mt-3 text-sm text-slate-600">{bundle.data.riskAssessment.confidenceContext}</p>
                    <Link to={`/evidence/${caseId}`} className="mt-3 inline-block text-sm font-medium text-action-600 hover:underline">
                      Open full evidence report
                    </Link>
                  </>
                )}
              </Card>
            </div>
          )}

          {activeTab === 'document' && (
            <Card>
              {bundle.isLoading && <SkeletonLines count={4} />}
              {bundle.error && <ErrorState message={bundle.error.message} onRetry={bundle.reload} />}
              {bundle.data && (
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div>
                    <h2 className="mb-3 font-semibold text-navy">Pipeline progress</h2>
                    <PipelineStatus stages={bundle.data.pipeline} compact />
                  </div>
                  <div>
                    <h2 className="mb-3 font-semibold text-navy">Document preview</h2>
                    {bundle.data.document.sides.length === 0 ? (
                      <EmptyState title="No document uploaded yet" description="This screening has not received document images." />
                    ) : (
                      <DocumentSchematic
                        title={caseRecord.id}
                        sideLabel="Front"
                        documentType={caseRecord.documentType}
                        showHighlights={false}
                      />
                    )}
                    <Button className="mt-4" size="sm" onClick={handleBeginReview}>
                      Open review workspace
                    </Button>
                  </div>
                </div>
              )}
            </Card>
          )}

          {activeTab === 'identity' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <Card>
                <h2 className="mb-3 font-semibold text-navy">Face comparison</h2>
                {bundle.isLoading && <SkeletonLines count={3} />}
                {bundle.data && (
                  <div className="space-y-2 text-sm">
                    <p className="text-slate-600">{bundle.data.faceComparison.notes}</p>
                    {bundle.data.faceComparison.livePhotoAvailable && (
                      <p className="text-navy">Similarity score: {bundle.data.faceComparison.similarityScore}/100</p>
                    )}
                    <ConfidenceBadge level={bundle.data.faceComparison.livePhotoAvailable ? 'medium' : 'low'} />
                  </div>
                )}
              </Card>
              <Card>
                <h2 className="mb-3 font-semibold text-navy">Relationship indicators</h2>
                {bundle.isLoading && <SkeletonLines count={3} />}
                {bundle.data && bundle.data.relationshipIndicators.length === 0 && (
                  <EmptyState title="No relationship indicators" description="No related identity records were found for this case." />
                )}
                {bundle.data && bundle.data.relationshipIndicators.length > 0 && (
                  <RelationshipGraph
                    caseId={caseRecord.id}
                    subjectInitials={caseRecord.subjectInitials}
                    indicators={bundle.data.relationshipIndicators}
                  />
                )}
              </Card>
            </div>
          )}

          {activeTab === 'evidence' && (
            <Card>
              {bundle.isLoading && <SkeletonLines count={3} />}
              {bundle.data && (
                <div>
                  <p className="text-3xl font-semibold text-navy">{bundle.data.riskAssessment.score}</p>
                  <p className="mb-4 text-sm text-slate-500">Risk score out of 100 · {bundle.data.riskAssessment.level} risk</p>
                  <p className="text-sm text-slate-600">{bundle.data.riskAssessment.confidenceContext}</p>
                  <Button className="mt-4" size="sm" onClick={() => navigate(`/evidence/${caseId}`)}>
                    Open full evidence report
                  </Button>
                </div>
              )}
            </Card>
          )}

          {activeTab === 'report' && (
            <Card>
              <h2 className="mb-2 font-semibold text-navy">Printable report</h2>
              <p className="mb-4 text-sm text-slate-500">
                A print-ready summary of findings, decision status and audit timestamps for this case.
              </p>
              <Button size="sm" onClick={() => navigate(`/reports/${caseId}`)}>
                Open report preview
              </Button>
            </Card>
          )}

          {activeTab === 'audit' && (
            <Card>
              <h2 className="mb-4 font-semibold text-navy">Full audit trail</h2>
              {auditLog.isLoading && <SkeletonLines count={5} />}
              {auditLog.error && <ErrorState message={auditLog.error.message} onRetry={auditLog.reload} />}
              {auditLog.data && (
                <ul className="divide-y divide-border">
                  {auditLog.data.items.map((event) => (
                    <li key={event.id} className="py-3 text-sm">
                      <p className="text-slate-700">{event.description}</p>
                      <p className="mt-0.5 text-xs text-slate-400">
                        {typeof event.actor === 'string' ? 'System' : event.actor.name} · {formatDateTime(event.timestamp)} · {event.type.replace(/_/g, ' ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

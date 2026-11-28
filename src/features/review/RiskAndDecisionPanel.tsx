import { useState } from 'react';
import { AlertTriangle, CheckCircle2, ClipboardX, FileWarning, Gavel } from 'lucide-react';
import type { CaseStatus, DecisionAction, OfficerDecision, RiskAssessment } from '../../types';
import { Button, Card } from '../../components/ui/primitives';
import { Modal } from '../../components/ui/Modal';
import { reviewApi } from '../../services/api/reviewApi';
import { formatDateTime } from '../../utils/formatters';
import { cn } from '../../utils/cn';

const weightRank: Record<'major' | 'moderate' | 'minor', number> = { major: 3, moderate: 2, minor: 1 };
const weightLabel: Record<'major' | 'moderate' | 'minor', string> = { major: 'Major factor', moderate: 'Moderate factor', minor: 'Minor factor' };
const weightClasses: Record<'major' | 'moderate' | 'minor', string> = {
  major: 'bg-danger-50 text-danger',
  moderate: 'bg-warning-50 text-warning',
  minor: 'bg-slate-100 text-slate-600',
};

const actionOptions: { action: DecisionAction; label: string; icon: typeof CheckCircle2; description: string }[] = [
  { action: 'clear_close', label: 'Clear and close case', icon: CheckCircle2, description: 'Checks were consistent with a genuine document.' },
  { action: 'escalate', label: 'Escalate for secondary review', icon: AlertTriangle, description: 'Send to a specialist reviewer for a closer look.' },
  { action: 'request_additional_document', label: 'Request additional document', icon: FileWarning, description: 'Ask the subject to provide a supporting document.' },
  { action: 'mark_inconclusive', label: 'Mark as inconclusive', icon: ClipboardX, description: 'Evidence does not clearly support either outcome yet.' },
];

const actionLabel: Record<DecisionAction, string> = {
  clear_close: 'Clear and close case',
  escalate: 'Escalate for secondary review',
  request_additional_document: 'Request additional document',
  mark_inconclusive: 'Mark as inconclusive',
};

function riskScoreColor(score: number): string {
  if (score >= 70) return 'text-danger';
  if (score >= 35) return 'text-warning';
  return 'text-success';
}

export function RiskAndDecisionPanel({
  caseId,
  riskAssessment,
  decision,
  status,
  onDecisionSubmitted,
}: {
  caseId: string;
  riskAssessment: RiskAssessment;
  decision: OfficerDecision | null;
  status: CaseStatus;
  onDecisionSubmitted: () => void;
}) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<DecisionAction | null>(null);
  const [rationale, setRationale] = useState('');
  const [note, setNote] = useState('');
  const [rationaleError, setRationaleError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const sortedReasons = [...riskAssessment.reasons].sort((a, b) => weightRank[b.weight] - weightRank[a.weight]);

  function openConfirmation() {
    if (!selectedAction) return;
    if (rationale.trim().length < 10) {
      setRationaleError('Add a rationale of at least 10 characters before continuing.');
      return;
    }
    setRationaleError(null);
    setConfirmOpen(true);
  }

  async function finalizeDecision() {
    if (!selectedAction) return;
    setIsSubmitting(true);
    setSubmitError(null);
    const result = await reviewApi.submitDecision(caseId, { action: selectedAction, rationale, note: note || undefined });
    setIsSubmitting(false);
    if (result.status === 'success') {
      setConfirmOpen(false);
      setDrawerOpen(false);
      setSelectedAction(null);
      setRationale('');
      setNote('');
      onDecisionSubmitted();
    } else {
      setSubmitError(result.error.message);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-1 font-semibold text-navy">Risk assessment</h2>
        <p className={cn('text-4xl font-semibold', riskScoreColor(riskAssessment.score))}>{riskAssessment.score}</p>
        <p className="mb-3 text-sm text-slate-500">out of 100 · {riskAssessment.level} risk</p>
        <p className="text-sm text-slate-600">{riskAssessment.confidenceContext}</p>

        <h3 className="mb-2 mt-5 text-sm font-medium text-navy">Ranked reasons for review</h3>
        {sortedReasons.length === 0 ? (
          <p className="text-sm text-slate-500">No indicators were flagged during automated checks.</p>
        ) : (
          <ul className="space-y-2">
            {sortedReasons.map((reason) => (
              <li key={reason.id} className="flex items-start justify-between gap-2 rounded-md border border-border p-2.5">
                <span className="text-sm text-slate-700">{reason.label}</span>
                <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-xs font-medium', weightClasses[reason.weight])}>
                  {weightLabel[reason.weight]}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <h2 className="mb-1 font-semibold text-navy">Review status</h2>
        {decision ? (
          <div className="space-y-2">
            <p className="text-sm font-medium text-navy">Decision recorded: {actionLabel[decision.action]}</p>
            <p className="text-sm text-slate-600">{decision.rationale}</p>
            {decision.note && <p className="text-sm text-slate-500">Note: {decision.note}</p>}
            <p className="text-xs text-slate-400">
              {decision.decidedBy.name} · {formatDateTime(decision.decidedAt)} · demo action, local only
            </p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-500">
              This case is currently <span className="font-medium text-navy">{status.replace(/_/g, ' ')}</span>. A human
              officer must record a decision — Pramaan does not decide automatically.
            </p>
            <Button icon={<Gavel className="h-4 w-4" aria-hidden="true" />} onClick={() => setDrawerOpen(true)} fullWidth>
              Record officer decision
            </Button>
          </>
        )}
      </Card>

      {drawerOpen && (
        <div className="fixed inset-0 z-40 flex justify-end">
          <button aria-label="Close decision drawer" className="absolute inset-0 bg-navy-900/40" onClick={() => setDrawerOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="decision-drawer-title"
            className="relative z-10 flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-xl"
          >
            <h2 id="decision-drawer-title" className="text-lg font-semibold text-navy">
              Officer decision
            </h2>
            <p className="mt-1 text-sm text-slate-500">Choose an outcome and provide a mandatory rationale.</p>

            <fieldset className="mt-5 space-y-2">
              <legend className="sr-only">Decision action</legend>
              {actionOptions.map((option) => (
                <label
                  key={option.action}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-md border p-3 focus-within:ring-2 focus-within:ring-action',
                    selectedAction === option.action ? 'border-action bg-action-50' : 'border-border hover:bg-navy-50',
                  )}
                >
                  <input
                    type="radio"
                    name="decision-action"
                    value={option.action}
                    checked={selectedAction === option.action}
                    onChange={() => setSelectedAction(option.action)}
                    className="mt-1 h-4 w-4 text-action focus-visible:ring-2 focus-visible:ring-action"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 text-sm font-medium text-navy">
                      <option.icon className="h-4 w-4" aria-hidden="true" />
                      {option.label}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">{option.description}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <div className="mt-5">
              <label htmlFor="decision-rationale" className="mb-1.5 block text-sm font-medium text-navy">
                Rationale <span className="text-danger">(required)</span>
              </label>
              <textarea
                id="decision-rationale"
                value={rationale}
                onChange={(e) => setRationale(e.target.value)}
                rows={4}
                aria-invalid={Boolean(rationaleError)}
                aria-describedby={rationaleError ? 'rationale-error' : undefined}
                className="w-full rounded-md border border-border p-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                placeholder="Summarize what evidence informed this decision."
              />
              {rationaleError && (
                <p id="rationale-error" className="mt-1.5 text-xs text-danger">
                  {rationaleError}
                </p>
              )}
            </div>

            <div className="mt-4">
              <label htmlFor="decision-note" className="mb-1.5 block text-sm font-medium text-navy">
                Additional note <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="decision-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                rows={2}
                className="w-full rounded-md border border-border p-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              />
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setDrawerOpen(false)}>
                Cancel
              </Button>
              <Button disabled={!selectedAction} onClick={openConfirmation}>
                Review &amp; finalize
              </Button>
            </div>
          </div>
        </div>
      )}

      {confirmOpen && selectedAction && (
        <Modal
          title="Confirm officer decision"
          onClose={() => !isSubmitting && setConfirmOpen(false)}
          footer={
            <>
              <Button variant="ghost" onClick={() => setConfirmOpen(false)} disabled={isSubmitting}>
                Go back
              </Button>
              <Button onClick={finalizeDecision} disabled={isSubmitting}>
                {isSubmitting ? 'Recording…' : 'Confirm decision'}
              </Button>
            </>
          }
        >
          <p className="mb-2">
            You are about to record: <span className="font-medium text-navy">{actionLabel[selectedAction]}</span>
          </p>
          <p className="mb-2 rounded-md bg-bg p-3 text-slate-600">{rationale}</p>
          {note && <p className="text-slate-500">Note: {note}</p>}
          <p className="mt-3 text-xs text-slate-400">
            This is a demo action and will only update local, in-memory data. It creates an audit event.
          </p>
          {submitError && (
            <p role="alert" className="mt-3 rounded-md bg-danger-50 px-3 py-2 text-sm text-danger">
              {submitError}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}

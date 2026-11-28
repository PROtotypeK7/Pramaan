import type { ApiResult, CaseStatus, DecisionInput, OfficerDecision, ReviewBundle } from '../../types';
import type { ReviewApi } from '../api/reviewApi';
import { appendAudit, currentOfficer, getBundle, setDecision, updateCase } from './data/seed';
import { generateId } from '../../utils/id';
import { notFoundError, simulate, simulateError, validationError } from './latency';

function statusForAction(action: DecisionInput['action']): CaseStatus {
  switch (action) {
    case 'clear_close':
      return 'cleared';
    case 'escalate':
      return 'escalated';
    case 'request_additional_document':
      return 'needs_review';
    case 'mark_inconclusive':
      return 'closed';
    default:
      return 'needs_review';
  }
}

export const mockReviewApi: ReviewApi = {
  async getReviewBundle(caseId): Promise<ApiResult<ReviewBundle>> {
    const bundle = getBundle(caseId);
    if (!bundle) return simulateError<ReviewBundle>(notFoundError(`No case found with ID ${caseId}.`));
    return simulate(() => ({
      case: bundle.case,
      document: bundle.document,
      extractedFields: bundle.extractedFields,
      validationChecks: bundle.validationChecks,
      forensicFindings: bundle.forensicFindings,
      faceComparison: bundle.faceComparison,
      relationshipIndicators: bundle.relationshipIndicators,
      riskAssessment: bundle.riskAssessment,
      pipeline: bundle.pipeline,
      decision: bundle.decision,
    }));
  },

  async submitDecision(caseId, input: DecisionInput): Promise<ApiResult<OfficerDecision>> {
    if (input.rationale.trim().length < 10) {
      return { status: 'error', error: validationError('Add a rationale of at least 10 characters before finalising.') };
    }
    const bundle = getBundle(caseId);
    if (!bundle) return simulateError<OfficerDecision>(notFoundError());

    return simulate(() => {
      const decision: OfficerDecision = {
        id: generateId('dec'),
        caseId,
        action: input.action,
        rationale: input.rationale.trim(),
        note: input.note?.trim() || undefined,
        decidedBy: currentOfficer,
        decidedAt: new Date().toISOString(),
        isDemoAction: true,
      };
      setDecision(caseId, decision);
      const newStatus = statusForAction(input.action);
      updateCase(caseId, { status: newStatus });
      appendAudit({
        id: generateId('evt'),
        caseId,
        type: 'decision_made',
        actor: currentOfficer,
        timestamp: new Date().toISOString(),
        description: `Decision recorded: ${input.action.replace(/_/g, ' ')} (demo action, local only).`,
        isDemoEvent: true,
      });
      appendAudit({
        id: generateId('evt'),
        caseId,
        type: 'status_changed',
        actor: 'system',
        timestamp: new Date().toISOString(),
        description: `Case status changed to "${newStatus.replace(/_/g, ' ')}".`,
        isDemoEvent: true,
      });
      return decision;
    }, { latencyMs: 700 });
  },
};

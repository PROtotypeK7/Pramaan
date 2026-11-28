import type { OfficerRef } from './common';

export type DecisionAction =
  | 'clear_close'
  | 'escalate'
  | 'request_additional_document'
  | 'mark_inconclusive';

export interface OfficerDecision {
  id: string;
  caseId: string;
  action: DecisionAction;
  rationale: string;
  note?: string;
  decidedBy: OfficerRef;
  decidedAt: string;
  isDemoAction: true;
}

export interface DecisionInput {
  action: DecisionAction;
  rationale: string;
  note?: string;
}

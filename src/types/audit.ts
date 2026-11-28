import type { OfficerRef } from './common';

export type AuditEventType =
  | 'case_created'
  | 'case_assigned'
  | 'case_viewed'
  | 'note_added'
  | 'draft_saved'
  | 'review_started'
  | 'document_uploaded'
  | 'ocr_completed'
  | 'validation_completed'
  | 'forensics_completed'
  | 'face_check_completed'
  | 'cross_identity_completed'
  | 'evidence_generated'
  | 'decision_made'
  | 'report_exported'
  | 'status_changed';

export interface AuditEvent {
  id: string;
  caseId: string;
  type: AuditEventType;
  actor: OfficerRef | 'system';
  timestamp: string;
  description: string;
  isDemoEvent: true;
}

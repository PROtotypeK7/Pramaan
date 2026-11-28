import type { BoundingBox, ConfidenceLevel, Severity } from './common';

export type ForensicCategory =
  | 'pixel_forensics'
  | 'compression'
  | 'texture'
  | 'text_edge'
  | 'field_format';

export interface ForensicFinding {
  id: string;
  caseId: string;
  title: string;
  category: ForensicCategory;
  severity: Severity;
  confidence: ConfidenceLevel;
  confidenceScore: number;
  affectedRegion?: BoundingBox;
  affectedField?: string;
  summary: string;
  whyFlagged: string;
  supportingEvidence: string[];
}

export type FaceComparisonOutcome =
  | 'match'
  | 'requires_review'
  | 'mismatch'
  | 'insufficient_data';

export interface FaceComparison {
  id: string;
  caseId: string;
  documentPhotoRegion: BoundingBox;
  livePhotoAvailable: boolean;
  similarityScore: number;
  outcome: FaceComparisonOutcome;
  notes: string;
}

export type RelationshipIndicatorType =
  | 'possible_duplicate_face'
  | 'shared_contact'
  | 'shared_address'
  | 'shared_document_number_pattern';

export interface RelationshipIndicator {
  id: string;
  caseId: string;
  relatedCaseId: string;
  relatedSubjectInitials: string;
  indicatorType: RelationshipIndicatorType;
  confidence: ConfidenceLevel;
  description: string;
}

export type PipelineStageKey =
  | 'upload'
  | 'ocr'
  | 'validation'
  | 'forensics'
  | 'face'
  | 'cross_identity'
  | 'evidence'
  | 'decision';

export type PipelineStageStatus = 'complete' | 'in_progress' | 'pending' | 'attention';

export interface PipelineStage {
  key: PipelineStageKey;
  label: string;
  status: PipelineStageStatus;
  detail?: string;
}

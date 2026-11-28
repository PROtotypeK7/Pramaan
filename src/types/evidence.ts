import type { ConfidenceLevel, Severity } from './common';

export type EvidenceGroupKey =
  | 'ocr_validation'
  | 'pixel_forensics'
  | 'face_comparison'
  | 'relationship_indicators';

export interface EvidenceItem {
  id: string;
  caseId: string;
  group: EvidenceGroupKey;
  title: string;
  whatIsSuspicious: string;
  whereItIsSuspicious: string;
  whyFlagged: string;
  whatSupportsAlert: string[];
  severity: Severity;
  confidence: ConfidenceLevel;
}

export interface DocumentIntegrityCheck {
  id: string;
  label: string;
  result: 'consistent' | 'inconsistent' | 'not_available';
  detail: string;
}

export interface FieldComparisonEntry {
  id: string;
  fieldLabel: string;
  extractedValue: string;
  expectedFormat: string;
  isConsistent: boolean;
}

export interface EvidenceReport {
  caseId: string;
  summary: string;
  groups: Record<EvidenceGroupKey, EvidenceItem[]>;
  integrityChecks: DocumentIntegrityCheck[];
  fieldComparisons: FieldComparisonEntry[];
  generatedAt: string;
}

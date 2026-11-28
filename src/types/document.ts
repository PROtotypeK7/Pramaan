import type { BoundingBox, ConfidenceLevel, DocumentType, OfficerRef } from './common';

export type DocumentSideLabel = 'front' | 'back' | 'data_page' | 'photo_page';

export interface DocumentSide {
  id: string;
  label: DocumentSideLabel;
  captureQuality: 'good' | 'fair' | 'poor';
  width: number;
  height: number;
}

export interface DocumentRecord {
  id: string;
  caseId: string;
  documentType: DocumentType;
  issuingAuthority: string;
  sides: DocumentSide[];
  uploadedAt: string;
  uploadedBy: OfficerRef;
}

/** A single page/side selected by the officer on the "New screening" form,
 * before the case exists. Captured client-side only — this prototype does
 * not transmit the underlying file to a server. */
export interface UploadedDocumentFile {
  side: DocumentSideLabel;
  name: string;
  size: number;
  width: number;
  height: number;
}

export type FieldStatus = 'match' | 'mismatch' | 'low_confidence' | 'unreadable';

export interface ExtractedField {
  id: string;
  label: string;
  value: string;
  expectedFormatHint?: string;
  confidence: ConfidenceLevel;
  confidenceScore: number;
  status: FieldStatus;
  sourceRegion?: BoundingBox;
  note?: string;
}

export type ValidationCategory =
  | 'ocr'
  | 'format'
  | 'mrz'
  | 'security_feature'
  | 'expiry';

export type ValidationResult = 'passed' | 'failed' | 'needs_review';

export interface ValidationCheck {
  id: string;
  name: string;
  category: ValidationCategory;
  result: ValidationResult;
  description: string;
  relatedFieldId?: string;
}

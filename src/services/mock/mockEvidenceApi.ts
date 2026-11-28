import type {
  ApiResult,
  DocumentIntegrityCheck,
  EvidenceGroupKey,
  EvidenceItem,
  EvidenceReport,
  FieldComparisonEntry,
} from '../../types';
import type { EvidenceApi } from '../api/evidenceApi';
import type { CaseBundle } from './data/seed';
import { getBundle } from './data/seed';
import { notFoundError, simulate, simulateError } from './latency';

function buildEvidenceItems(bundle: CaseBundle): Record<EvidenceGroupKey, EvidenceItem[]> {
  const groups: Record<EvidenceGroupKey, EvidenceItem[]> = {
    ocr_validation: [],
    pixel_forensics: [],
    face_comparison: [],
    relationship_indicators: [],
  };

  bundle.validationChecks
    .filter((c) => c.result !== 'passed')
    .forEach((check) => {
      groups.ocr_validation.push({
        id: `${check.id}-evidence`,
        caseId: bundle.case.id,
        group: 'ocr_validation',
        title: `${check.name} — ${check.result === 'failed' ? 'failed' : 'needs review'}`,
        whatIsSuspicious: check.description,
        whereItIsSuspicious: check.relatedFieldId ? `Field: ${check.relatedFieldId}` : 'Document-level check',
        whyFlagged: `This is an automated ${check.category.replace('_', ' ')} check comparing the document against expected patterns for its type.`,
        whatSupportsAlert: [`Result: ${check.result === 'failed' ? 'Failed' : 'Needs officer review'}`],
        severity: check.result === 'failed' ? 'medium' : 'low',
        confidence: 'medium',
      });
    });

  bundle.forensicFindings.forEach((finding) => {
    const group: EvidenceGroupKey = finding.category === 'field_format' ? 'ocr_validation' : 'pixel_forensics';
    groups[group].push({
      id: `${finding.id}-evidence`,
      caseId: bundle.case.id,
      group,
      title: finding.title,
      whatIsSuspicious: finding.summary,
      whereItIsSuspicious: finding.affectedRegion
        ? 'Highlighted region on the document image'
        : finding.affectedField
          ? `Field: ${finding.affectedField}`
          : 'Not localized to a specific region',
      whyFlagged: finding.whyFlagged,
      whatSupportsAlert: finding.supportingEvidence,
      severity: finding.severity,
      confidence: finding.confidence,
    });
  });

  const face = bundle.faceComparison;
  if (face.outcome !== 'match') {
    groups.face_comparison.push({
      id: `${face.id}-evidence`,
      caseId: bundle.case.id,
      group: 'face_comparison',
      title:
        face.outcome === 'insufficient_data'
          ? 'Face comparison could not be completed'
          : 'Face comparison requires review',
      whatIsSuspicious: face.notes,
      whereItIsSuspicious: 'Document photo region compared against the live capture',
      whyFlagged:
        face.outcome === 'insufficient_data'
          ? 'No live capture was available at the time of screening, so an automated similarity score could not be produced.'
          : 'The automated similarity score fell below the threshold used to auto-confirm a match.',
      whatSupportsAlert: face.livePhotoAvailable
        ? [`Similarity score: ${face.similarityScore}/100`]
        : ['Live capture not available for this screening'],
      severity: face.outcome === 'mismatch' ? 'high' : face.outcome === 'requires_review' ? 'medium' : 'low',
      confidence: face.livePhotoAvailable ? 'medium' : 'low',
    });
  }

  bundle.relationshipIndicators.forEach((indicator) => {
    groups.relationship_indicators.push({
      id: `${indicator.id}-evidence`,
      caseId: bundle.case.id,
      group: 'relationship_indicators',
      title: 'Potentially related identity record',
      whatIsSuspicious: indicator.description,
      whereItIsSuspicious: `Related case ${indicator.relatedCaseId} (subject ${indicator.relatedSubjectInitials})`,
      whyFlagged:
        'A shared attribute was detected between this case and another record. This does not by itself establish identity or wrongdoing.',
      whatSupportsAlert: [`Indicator type: ${indicator.indicatorType.replace(/_/g, ' ')}`, `Confidence: ${indicator.confidence}`],
      severity: indicator.confidence === 'high' ? 'high' : indicator.confidence === 'medium' ? 'medium' : 'low',
      confidence: indicator.confidence,
    });
  });

  return groups;
}

function buildIntegrityChecks(bundle: CaseBundle): DocumentIntegrityCheck[] {
  return bundle.validationChecks.map((check) => ({
    id: `${check.id}-integrity`,
    label: check.name,
    result: check.result === 'passed' ? 'consistent' : check.result === 'failed' ? 'inconsistent' : 'not_available',
    detail: check.description,
  }));
}

function buildFieldComparisons(bundle: CaseBundle): FieldComparisonEntry[] {
  return bundle.extractedFields.map((field) => ({
    id: `${field.id}-comparison`,
    fieldLabel: field.label,
    extractedValue: field.value,
    expectedFormat: field.expectedFormatHint ?? 'Standard format for this document type',
    isConsistent: field.status === 'match',
  }));
}

function buildSummary(bundle: CaseBundle): string {
  const { level, score, reasons } = bundle.riskAssessment;
  if (reasons.length === 0) {
    return `This screening produced a ${level} risk score of ${score} out of 100. No fields, forensic checks or comparisons were flagged for review.`;
  }
  return `This screening produced a ${level} risk score of ${score} out of 100, based on ${reasons.length} flagged indicator${reasons.length === 1 ? '' : 's'} across the checks below. Each item explains what was flagged, where, and why — officer review is required before any decision is made.`;
}

export const mockEvidenceApi: EvidenceApi = {
  async getEvidenceReport(caseId): Promise<ApiResult<EvidenceReport>> {
    const bundle = getBundle(caseId);
    if (!bundle) return simulateError<EvidenceReport>(notFoundError());
    return simulate(() => ({
      caseId,
      summary: buildSummary(bundle),
      groups: buildEvidenceItems(bundle),
      integrityChecks: buildIntegrityChecks(bundle),
      fieldComparisons: buildFieldComparisons(bundle),
      generatedAt: new Date().toISOString(),
    }));
  },
};

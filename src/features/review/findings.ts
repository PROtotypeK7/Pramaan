import type { BoundingBox, ConfidenceLevel, ReviewBundle, Severity } from '../../types';

export interface DisplayFinding {
  id: string;
  title: string;
  severity: Severity;
  confidence: ConfidenceLevel;
  regionOrField: string;
  summary: string;
  whyFlagged: string;
  supportingEvidence: string[];
  sourceType: 'forensic' | 'face' | 'relationship';
  affectedRegion?: BoundingBox;
}

export function buildDisplayFindings(bundle: ReviewBundle): DisplayFinding[] {
  const findings: DisplayFinding[] = bundle.forensicFindings.map((f) => ({
    id: f.id,
    title: f.title,
    severity: f.severity,
    confidence: f.confidence,
    regionOrField: f.affectedRegion ? 'Highlighted region on document image' : f.affectedField ?? 'Not localized',
    summary: f.summary,
    whyFlagged: f.whyFlagged,
    supportingEvidence: f.supportingEvidence,
    sourceType: 'forensic',
    affectedRegion: f.affectedRegion,
  }));

  const face = bundle.faceComparison;
  if (face.outcome !== 'match') {
    findings.push({
      id: face.id,
      title:
        face.outcome === 'insufficient_data' ? 'Face comparison could not be completed' : 'Face comparison requires review',
      severity: face.outcome === 'mismatch' ? 'high' : face.outcome === 'requires_review' ? 'medium' : 'low',
      confidence: face.livePhotoAvailable ? 'medium' : 'low',
      regionOrField: 'Document photo region',
      summary: face.notes,
      whyFlagged: face.livePhotoAvailable
        ? 'The automated similarity score fell below the threshold used to auto-confirm a match.'
        : 'No live capture was submitted, so a similarity score could not be produced.',
      supportingEvidence: face.livePhotoAvailable ? [`Similarity score: ${face.similarityScore}/100`] : ['Live capture not available'],
      sourceType: 'face',
      affectedRegion: face.documentPhotoRegion,
    });
  }

  bundle.relationshipIndicators.forEach((indicator) => {
    findings.push({
      id: indicator.id,
      title: 'Potentially related identity record',
      severity: indicator.confidence === 'high' ? 'high' : indicator.confidence === 'medium' ? 'medium' : 'low',
      confidence: indicator.confidence,
      regionOrField: `Related case ${indicator.relatedCaseId}`,
      summary: indicator.description,
      whyFlagged:
        'A shared attribute was detected between this case and another record. This does not by itself establish identity or wrongdoing.',
      supportingEvidence: [`Indicator type: ${indicator.indicatorType.replace(/_/g, ' ')}`],
      sourceType: 'relationship',
    });
  });

  const severityRank: Record<Severity, number> = { high: 3, medium: 2, low: 1, info: 0 };
  return findings.sort((a, b) => severityRank[b.severity] - severityRank[a.severity]);
}

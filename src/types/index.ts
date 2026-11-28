export * from './common';
export * from './auth';
export * from './case';
export * from './document';
export * from './forensics';
export * from './risk';
export * from './evidence';
export * from './decision';
export * from './audit';

import type { Case } from './case';
import type { DocumentRecord, ExtractedField, ValidationCheck } from './document';
import type { ForensicFinding, FaceComparison, RelationshipIndicator, PipelineStage } from './forensics';
import type { RiskAssessment } from './risk';
import type { OfficerDecision } from './decision';

/**
 * Everything the /review/:caseId workspace needs in one aggregate.
 * Kept separate from the underlying entities so a future backend can
 * choose to serve this as one endpoint or compose it from several.
 */
export interface ReviewBundle {
  case: Case;
  document: DocumentRecord;
  extractedFields: ExtractedField[];
  validationChecks: ValidationCheck[];
  forensicFindings: ForensicFinding[];
  faceComparison: FaceComparison;
  relationshipIndicators: RelationshipIndicator[];
  riskAssessment: RiskAssessment;
  pipeline: PipelineStage[];
  decision: OfficerDecision | null;
}

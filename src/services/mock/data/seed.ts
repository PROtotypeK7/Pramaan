import type {
  AuditEvent,
  AuditEventType,
  Case,
  CaseStatus,
  CaseVolumePoint,
  DashboardSummary,
  DocumentRecord,
  DocumentType,
  ExtractedField,
  FaceComparison,
  ForensicCategory,
  ForensicFinding,
  OfficerDecision,
  OfficerProfile,
  OfficerRef,
  PipelineStage,
  RelationshipIndicator,
  RiskAssessment,
  RiskLevel,
  RiskReason,
  Severity,
  ValidationCheck,
} from '../../../types';
import { generateCaseId } from '../../../utils/id';

// ---------------------------------------------------------------------------
// Seeded PRNG (mulberry32) so the demo dataset is stable across reloads.
// ---------------------------------------------------------------------------
function mulberry32(seed: number) {
  let a = seed;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20260914);
const pick = <T>(items: readonly T[]): T => items[Math.floor(rng() * items.length)] as T;
const chance = (probability: number): boolean => rng() < probability;
const intBetween = (min: number, max: number): number => Math.floor(rng() * (max - min + 1)) + min;

// ---------------------------------------------------------------------------
// Reference data
// ---------------------------------------------------------------------------
export const officers: OfficerRef[] = [
  { id: 'off-01', name: 'R. Deshmukh', badgeId: 'BD-2214', initials: 'RD' },
  { id: 'off-02', name: 'A. Krishnan', badgeId: 'BD-3067', initials: 'AK' },
  { id: 'off-03', name: 'S. Bhattacharya', badgeId: 'BD-1889', initials: 'SB' },
  { id: 'off-04', name: 'M. Fernandes', badgeId: 'BD-2450', initials: 'MF' },
  { id: 'off-05', name: 'P. Choudhary', badgeId: 'BD-3312', initials: 'PC' },
  { id: 'off-06', name: 'N. Iyer', badgeId: 'BD-1276', initials: 'NI' },
];

export const currentOfficer: OfficerProfile = {
  id: 'off-00',
  name: 'K. Rawat',
  badgeId: 'BD-1042',
  initials: 'KR',
  email: 'k.rawat@checkpoint.gov.demo',
  role: 'Verification Officer, Grade II',
  checkpoint: 'IGI Airport T3, New Delhi',
  unit: 'Document Screening Unit',
};

export const checkpoints: string[] = [
  'IGI Airport T3, New Delhi',
  'Attari-Wagah Integrated Checkpost',
  'Chennai Port Passenger Terminal',
  'Kolkata Airport, Arrivals',
  'Mumbai CSMT Verification Desk',
  'Nhava Sheva Port',
  'Guwahati Airport, Arrivals',
  'Petrapole Land Port',
];

const documentTypes: DocumentType[] = [
  'passport',
  'national_id',
  'drivers_license',
  'visa',
  'residence_permit',
];

const issuingAuthorities: Record<DocumentType, string> = {
  passport: 'Passport Issuing Authority (Demo)',
  national_id: 'National Identity Registry (Demo)',
  drivers_license: 'Regional Transport Authority (Demo)',
  visa: 'Visa Issuing Mission (Demo)',
  residence_permit: 'Foreigners Registration Office (Demo)',
};

const initialsPool = 'ABCDEFGHJKLMNPQRSTUVWXYZ'.split('');
function randomSubjectInitials(): string {
  return `${pick(initialsPool)}.${pick(initialsPool)}.`;
}

// ---------------------------------------------------------------------------
// Finding templates (5 forensic categories named in the product brief)
// ---------------------------------------------------------------------------
interface FindingTemplate {
  category: ForensicCategory;
  title: string;
  buildSummary: () => string;
  buildWhy: () => string;
  buildEvidence: () => string[];
  region?: { x: number; y: number; width: number; height: number };
  field?: string;
}

const findingTemplates: FindingTemplate[] = [
  {
    category: 'pixel_forensics',
    title: 'Possible photo-region manipulation',
    buildSummary: () =>
      'Pixel-level analysis of the photo region shows discontinuities that can occur when an image has been digitally altered or replaced.',
    buildWhy: () =>
      'Error-level and noise-pattern analysis found a boundary around the photo that behaves differently from the surrounding document surface. This pattern is one that officers should visually confirm.',
    buildEvidence: () => [
      'Noise-pattern discontinuity detected at the photo edge',
      'Local error-level signature differs from the document background',
      'Lighting gradient across the photo is inconsistent with the rest of the page',
    ],
    region: { x: 8, y: 18, width: 26, height: 34 },
  },
  {
    category: 'texture',
    title: 'Inconsistent background texture',
    buildSummary: () =>
      'The security-pattern texture in one section of the document does not match the fine-grain pattern seen elsewhere on the same page.',
    buildWhy: () =>
      'Guilloché and micro-pattern comparison across the page found a region where line frequency and sharpness diverge from the surrounding print, which can indicate reprinting or overlay.',
    buildEvidence: () => [
      'Line-frequency variance exceeds the expected tolerance in one quadrant',
      'Micro-pattern sharpness drops sharply at the section boundary',
    ],
    region: { x: 52, y: 55, width: 34, height: 20 },
  },
  {
    category: 'compression',
    title: 'Compression artifact variation near document number',
    buildSummary: () =>
      'The compression signature around the document number differs from the rest of the capture, which can happen when that area was edited or re-saved separately.',
    buildWhy: () =>
      'Block-level compression analysis found a localized artifact pattern isolated to the document-number field rather than distributed across the full image.',
    buildEvidence: () => [
      'Localized JPEG block artifacts isolated to the document-number field',
      'Surrounding fields show a uniform, unrelated compression profile',
    ],
    field: 'Document number',
  },
  {
    category: 'text_edge',
    title: 'Unusual text-edge characteristics',
    buildSummary: () =>
      'Character edges in one printed line are softer or more irregular than the anti-aliasing profile used elsewhere on the document.',
    buildWhy: () =>
      'Edge-sharpness profiling compares anti-aliasing behaviour across all printed text. One line falls outside the tolerance band seen in the rest of the document.',
    buildEvidence: () => [
      'Edge-sharpness profile for one text line falls outside tolerance',
      'Character kerning is marginally inconsistent with the printed font',
    ],
    field: 'Name line',
  },
  {
    category: 'field_format',
    title: 'Field format inconsistency',
    buildSummary: () =>
      'An extracted field does not follow the character pattern expected for this document type and issuing authority.',
    buildWhy: () =>
      'The field value was compared against the known format mask for this document series. The observed pattern falls outside the expected structure.',
    buildEvidence: () => [
      'Character pattern does not match the expected format mask',
      'Checksum computed from the field does not resolve',
    ],
    field: 'Document number',
  },
];

function severityFromScore(score: number): Severity {
  if (score >= 78) return 'high';
  if (score >= 55) return 'medium';
  if (score >= 30) return 'low';
  return 'info';
}

function confidenceFromScore(score: number): 'low' | 'medium' | 'high' {
  if (score >= 75) return 'high';
  if (score >= 45) return 'medium';
  return 'low';
}

function deriveRiskLevel(score: number): RiskLevel {
  if (score >= 70) return 'high';
  if (score >= 35) return 'medium';
  return 'low';
}

// ---------------------------------------------------------------------------
// Bundle assembly
// ---------------------------------------------------------------------------
export interface CaseBundle {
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
  auditEvents: AuditEvent[];
}

const bundles = new Map<string, CaseBundle>();
export const caseList: Case[] = [];
let globalAuditLog: AuditEvent[] = [];
let caseSequence = 4102;

function minutesAgo(minutes: number, from: Date): Date {
  return new Date(from.getTime() - minutes * 60000);
}

function pipelineForStatus(status: CaseStatus, hasFindings: boolean): PipelineStage[] {
  const labels: Record<PipelineStage['key'], string> = {
    upload: 'Document upload',
    ocr: 'OCR extraction',
    validation: 'Document validation',
    forensics: 'Pixel-level forensics',
    face: 'Face verification',
    cross_identity: 'Cross-identity indicators',
    evidence: 'Evidence report',
    decision: 'Officer decision',
  };
  const order: PipelineStage['key'][] = [
    'upload',
    'ocr',
    'validation',
    'forensics',
    'face',
    'cross_identity',
    'evidence',
    'decision',
  ];

  let completedThrough: number;
  switch (status) {
    case 'new':
      completedThrough = 0;
      break;
    case 'in_analysis':
      completedThrough = 2;
      break;
    default:
      completedThrough = 7;
  }

  return order.map((key, index) => {
    let stageStatus: PipelineStage['status'] = 'pending';
    if (index < completedThrough) stageStatus = 'complete';
    else if (index === completedThrough) {
      stageStatus = status === 'new' && index === 0 ? 'in_progress' : 'in_progress';
    }
    if (key === 'decision' && (status === 'cleared' || status === 'escalated' || status === 'closed')) {
      stageStatus = 'complete';
    } else if (key === 'decision' && status === 'needs_review') {
      stageStatus = hasFindings ? 'attention' : 'pending';
    }
    if (status === 'new' && key === 'upload') stageStatus = 'complete';
    return { key, label: labels[key], status: stageStatus };
  });
}

function buildAudit(
  caseId: string,
  type: AuditEventType,
  actor: OfficerRef | 'system',
  timestamp: Date,
  description: string,
): AuditEvent {
  return {
    id: `${caseId}-evt-${type}-${timestamp.getTime()}`,
    caseId,
    type,
    actor,
    timestamp: timestamp.toISOString(),
    description,
    isDemoEvent: true,
  };
}

function buildExtractedFields(riskLevel: RiskLevel, docType: DocumentType): ExtractedField[] {
  const base: Omit<ExtractedField, 'id' | 'status' | 'confidence' | 'confidenceScore'>[] = [
    { label: 'Full name', value: 'RAVEEN' + ' ' + pick(['KUMAR', 'SHARMA', 'NAIR', 'DEVI', 'SINGH']), sourceRegion: { x: 34, y: 20, width: 40, height: 6 } },
    { label: 'Document number', value: `${pick(['A', 'B', 'K', 'P'])}${intBetween(1000000, 9999999)}`, expectedFormatHint: 'Letter + 7 digits', sourceRegion: { x: 34, y: 30, width: 26, height: 6 } },
    { label: 'Date of birth', value: `${intBetween(1, 28)}-${pick(['01', '04', '07', '09', '11'])}-${intBetween(1965, 2002)}`, sourceRegion: { x: 34, y: 38, width: 22, height: 6 } },
    { label: 'Nationality', value: 'IND', sourceRegion: { x: 34, y: 46, width: 14, height: 6 } },
    { label: 'Sex', value: pick(['M', 'F', 'X']), sourceRegion: { x: 60, y: 46, width: 8, height: 6 } },
    { label: 'Date of issue', value: `${intBetween(1, 28)}-${pick(['02', '05', '08'])}-${intBetween(2018, 2023)}`, sourceRegion: { x: 34, y: 54, width: 22, height: 6 } },
    { label: 'Date of expiry', value: `${intBetween(1, 28)}-${pick(['02', '05', '08'])}-${intBetween(2025, 2032)}`, sourceRegion: { x: 34, y: 62, width: 22, height: 6 } },
    { label: docType === 'passport' ? 'MRZ status' : 'QR / barcode status', value: 'Readable', sourceRegion: { x: 8, y: 78, width: 84, height: 14 } },
  ];

  const problemCount = riskLevel === 'high' ? intBetween(2, 3) : riskLevel === 'medium' ? intBetween(1, 2) : chance(0.2) ? 1 : 0;
  const problemIndexes = new Set<number>();
  while (problemIndexes.size < problemCount) {
    problemIndexes.add(intBetween(0, base.length - 1));
  }

  return base.map((field, index) => {
    const isProblem = problemIndexes.has(index);
    const status: ExtractedField['status'] = isProblem
      ? pick(['mismatch', 'low_confidence', 'unreadable'] as const)
      : 'match';
    const confidenceScore = isProblem ? intBetween(35, 68) : intBetween(88, 99);
    return {
      ...field,
      id: `${field.label.toLowerCase().replace(/[^a-z]+/g, '-')}`,
      status,
      confidence: confidenceFromScore(confidenceScore),
      confidenceScore,
      note: isProblem
        ? status === 'unreadable'
          ? 'Character segmentation failed for part of this field.'
          : status === 'mismatch'
            ? 'Does not match the expected pattern for this issuing authority.'
            : 'Extracted with lower-than-usual confidence; verify visually.'
        : undefined,
    };
  });
}

function buildValidationChecks(riskLevel: RiskLevel): ValidationCheck[] {
  const templates: Omit<ValidationCheck, 'id' | 'result'>[] = [
    { name: 'MRZ / QR checksum', category: 'mrz', description: 'Verifies the check-digit pattern embedded in the machine-readable zone or QR payload.' },
    { name: 'Document number format', category: 'format', description: 'Confirms the document number matches the known format mask for this document series.' },
    { name: 'Expiry validity', category: 'expiry', description: 'Confirms the document has not expired and the issue/expiry pair is plausible.' },
    { name: 'Security feature presence', category: 'security_feature', description: 'Checks for expected security elements such as microprint zones and pattern registration.' },
    { name: 'OCR text confidence', category: 'ocr', description: 'Aggregate confidence across all extracted text regions.' },
  ];
  const failCount = riskLevel === 'high' ? intBetween(2, 3) : riskLevel === 'medium' ? intBetween(1, 2) : chance(0.15) ? 1 : 0;
  const failIdx = new Set<number>();
  while (failIdx.size < failCount) failIdx.add(intBetween(0, templates.length - 1));

  return templates.map((t, index): ValidationCheck => {
    const result: ValidationCheck['result'] = failIdx.has(index) ? pick(['failed', 'needs_review'] as const) : 'passed';
    return { ...t, id: `${t.category}-check`, result };
  });
}

function buildForensicFindings(caseId: string, riskLevel: RiskLevel): ForensicFinding[] {
  const count = riskLevel === 'high' ? intBetween(3, 4) : riskLevel === 'medium' ? intBetween(1, 2) : chance(0.15) ? 1 : 0;
  const shuffled = [...findingTemplates].sort(() => rng() - 0.5).slice(0, count);
  return shuffled.map((template, index) => {
    const score = riskLevel === 'high' ? intBetween(60, 96) : riskLevel === 'medium' ? intBetween(40, 74) : intBetween(20, 45);
    return {
      id: `${caseId}-finding-${index}`,
      caseId,
      title: template.title,
      category: template.category,
      severity: severityFromScore(score),
      confidence: confidenceFromScore(score),
      confidenceScore: score,
      affectedRegion: template.region,
      affectedField: template.field,
      summary: template.buildSummary(),
      whyFlagged: template.buildWhy(),
      supportingEvidence: template.buildEvidence(),
    };
  });
}

function buildFaceComparison(caseId: string, riskLevel: RiskLevel): FaceComparison {
  const livePhotoAvailable = chance(0.88);
  if (!livePhotoAvailable) {
    return {
      id: `${caseId}-face`,
      caseId,
      documentPhotoRegion: { x: 8, y: 18, width: 26, height: 34 },
      livePhotoAvailable: false,
      similarityScore: 0,
      outcome: 'insufficient_data',
      notes: 'No live capture was submitted with this screening, so an automated comparison could not run.',
    };
  }
  const score = riskLevel === 'high' ? intBetween(38, 72) : riskLevel === 'medium' ? intBetween(60, 85) : intBetween(88, 99);
  const outcome: FaceComparison['outcome'] =
    score >= 85 ? 'match' : score >= 60 ? 'requires_review' : 'mismatch';
  return {
    id: `${caseId}-face`,
    caseId,
    documentPhotoRegion: { x: 8, y: 18, width: 26, height: 34 },
    livePhotoAvailable: true,
    similarityScore: score,
    outcome,
    notes:
      outcome === 'match'
        ? 'Facial similarity falls comfortably within the expected range for a genuine match.'
        : outcome === 'requires_review'
          ? 'Facial similarity is below the automatic-match threshold. An officer should visually compare the document photo and live capture.'
          : 'Facial similarity is well below the expected range. Manual comparison is required before any decision is made.',
  };
}

function relationshipTemplates(): Omit<RelationshipIndicator, 'id' | 'caseId' | 'relatedCaseId' | 'relatedSubjectInitials'>[] {
  return [
    { indicatorType: 'possible_duplicate_face', confidence: 'medium', description: 'The document photo shares facial-embedding similarity with a photo on another record above the review threshold.' },
    { indicatorType: 'shared_contact', confidence: 'low', description: 'A contact number on file matches a contact number recorded against another case.' },
    { indicatorType: 'shared_address', confidence: 'medium', description: 'A declared address overlaps with an address recorded on another case within the last 12 months.' },
    { indicatorType: 'shared_document_number_pattern', confidence: 'low', description: 'The document number follows an unusually similar issuance pattern to another flagged record.' },
  ];
}

function buildRiskAssessment(
  caseId: string,
  findings: ForensicFinding[],
  face: FaceComparison,
  relationships: RelationshipIndicator[],
  checks: ValidationCheck[],
  targetLevel: RiskLevel,
  score: number,
): RiskAssessment {
  const reasons: RiskReason[] = [];
  findings.forEach((f) => {
    reasons.push({
      id: `${f.id}-reason`,
      label: f.title,
      weight: f.severity === 'high' ? 'major' : f.severity === 'medium' ? 'moderate' : 'minor',
      sourceType: 'forensic',
      sourceId: f.id,
    });
  });
  checks
    .filter((c) => c.result !== 'passed')
    .forEach((c) => {
      reasons.push({
        id: `${c.id}-reason`,
        label: `${c.name} — ${c.result === 'failed' ? 'failed' : 'needs review'}`,
        weight: c.result === 'failed' ? 'moderate' : 'minor',
        sourceType: 'validation',
        sourceId: c.id,
      });
    });
  if (face.outcome === 'requires_review' || face.outcome === 'mismatch') {
    reasons.push({
      id: `${face.id}-reason`,
      label: 'Face comparison requires review',
      weight: face.outcome === 'mismatch' ? 'major' : 'moderate',
      sourceType: 'face',
      sourceId: face.id,
    });
  }
  relationships.forEach((r) => {
    reasons.push({
      id: `${r.id}-reason`,
      label: 'Potentially related identity record',
      weight: r.confidence === 'high' ? 'major' : r.confidence === 'medium' ? 'moderate' : 'minor',
      sourceType: 'relationship',
      sourceId: r.id,
    });
  });

  const confidenceContext =
    targetLevel === 'high'
      ? 'Multiple independent signals point in the same direction. Confidence in this score is high, but it reflects pattern indicators, not a confirmed finding.'
      : targetLevel === 'medium'
        ? 'A small number of signals were flagged. Confidence in this score is moderate — officer review will help resolve the ambiguity.'
        : 'Checks were largely consistent with a genuine document. Confidence in this score is high.';

  return {
    caseId,
    score,
    level: targetLevel,
    confidenceContext,
    reasons,
    generatedAt: new Date().toISOString(),
  };
}

function buildCase(now: Date): CaseBundle {
  caseSequence += intBetween(1, 4);
  const id = generateCaseId(caseSequence);
  const docType = pick(documentTypes);
  const checkpoint = pick(checkpoints);

  const scoreRoll = rng();
  const riskLevel: RiskLevel = scoreRoll < 0.45 ? 'low' : scoreRoll < 0.78 ? 'medium' : 'high';
  const score =
    riskLevel === 'high'
      ? intBetween(70, 96)
      : riskLevel === 'medium'
        ? intBetween(35, 69)
        : intBetween(4, 34);

  const ageMinutes = intBetween(20, 60 * 24 * 9);
  const createdAt = minutesAgo(ageMinutes, now);

  let status: CaseStatus;
  const statusRoll = rng();
  if (ageMinutes < 45) {
    status = 'new';
  } else if (ageMinutes < 180) {
    status = statusRoll < 0.6 ? 'in_analysis' : 'needs_review';
  } else if (statusRoll < 0.3) {
    status = 'needs_review';
  } else if (statusRoll < 0.35) {
    status = 'escalated';
  } else if (statusRoll < 0.42 && riskLevel === 'high') {
    status = 'escalated';
  } else if (statusRoll < 0.85) {
    status = 'cleared';
  } else {
    status = 'closed';
  }
  // High risk cases skew toward needing review or escalation rather than quiet closure.
  if (riskLevel === 'high' && status === 'cleared' && chance(0.5)) {
    status = statusRoll < 0.5 ? 'escalated' : 'needs_review';
  }

  const decidedStatuses: CaseStatus[] = ['cleared', 'escalated', 'closed'];
  const isDecided = decidedStatuses.includes(status);
  const reviewMinutes = intBetween(8, 95);
  const updatedAt = isDecided ? minutesAgo(Math.max(ageMinutes - reviewMinutes, 2), now) : minutesAgo(intBetween(1, Math.min(ageMinutes, 240)), now);

  const assignedOfficer = status === 'new' && chance(0.5) ? null : pick(officers);
  const submittedBy = pick(officers);

  const caseRecord: Case = {
    id,
    status,
    riskLevel,
    riskScore: score,
    subjectInitials: randomSubjectInitials(),
    documentType: docType,
    checkpoint,
    assignedOfficer,
    submittedBy,
    createdAt: createdAt.toISOString(),
    updatedAt: updatedAt.toISOString(),
    tags: chance(0.15) ? ['expedited'] : [],
    isDemoData: true,
  };

  const document: DocumentRecord = {
    id: `${id}-doc`,
    caseId: id,
    documentType: docType,
    issuingAuthority: issuingAuthorities[docType],
    sides: [
      { id: `${id}-side-front`, label: docType === 'passport' ? 'data_page' : 'front', captureQuality: chance(0.85) ? 'good' : 'fair', width: 1011, height: 638 },
      { id: `${id}-side-back`, label: 'back', captureQuality: chance(0.85) ? 'good' : 'fair', width: 1011, height: 638 },
    ],
    uploadedAt: createdAt.toISOString(),
    uploadedBy: submittedBy,
  };

  const hasPipelineStarted = status !== 'new';
  const extractedFields = hasPipelineStarted ? buildExtractedFields(riskLevel, docType) : [];
  const validationChecks = hasPipelineStarted ? buildValidationChecks(riskLevel) : [];
  const forensicFindings = status !== 'new' && status !== 'in_analysis' ? buildForensicFindings(id, riskLevel) : [];
  const faceComparison = buildFaceComparison(id, riskLevel);

  let relationshipIndicators: RelationshipIndicator[] = [];
  if (status !== 'new' && status !== 'in_analysis') {
    const relCount = riskLevel === 'high' ? intBetween(0, 2) : riskLevel === 'medium' ? intBetween(0, 1) : 0;
    const pool = relationshipTemplates();
    relationshipIndicators = Array.from({ length: relCount }, (_, i) => {
      const tmpl = pick(pool);
      const relatedExisting = caseList.length > 0 && chance(0.6) ? pick(caseList) : null;
      return {
        id: `${id}-rel-${i}`,
        caseId: id,
        relatedCaseId: relatedExisting ? relatedExisting.id : generateCaseId(caseSequence - intBetween(5, 40)),
        relatedSubjectInitials: relatedExisting ? relatedExisting.subjectInitials : randomSubjectInitials(),
        ...tmpl,
      };
    });
  }

  const riskAssessment = buildRiskAssessment(
    id,
    forensicFindings,
    faceComparison,
    relationshipIndicators,
    validationChecks,
    riskLevel,
    score,
  );

  const pipeline = pipelineForStatus(status, forensicFindings.length > 0);

  let decision: OfficerDecision | null = null;
  const events: AuditEvent[] = [];
  events.push(buildAudit(id, 'case_created', 'system', createdAt, `Case ${id} created from a new document screening at ${checkpoint}.`));
  if (assignedOfficer) {
    events.push(buildAudit(id, 'case_assigned', 'system', minutesAgo(ageMinutes - 2, now), `Assigned to ${assignedOfficer.name}.`));
  }
  if (hasPipelineStarted) {
    events.push(buildAudit(id, 'document_uploaded', submittedBy, minutesAgo(ageMinutes - 1, now), 'Document images uploaded for processing.'));
    events.push(buildAudit(id, 'ocr_completed', 'system', minutesAgo(Math.max(ageMinutes - 4, 1), now), 'OCR extraction completed for all detected fields.'));
    events.push(buildAudit(id, 'validation_completed', 'system', minutesAgo(Math.max(ageMinutes - 6, 1), now), 'Document validation checks completed.'));
  }
  if (forensicFindings.length > 0 || status === 'needs_review' || isDecided) {
    events.push(buildAudit(id, 'forensics_completed', 'system', minutesAgo(Math.max(ageMinutes - 9, 1), now), 'Pixel-level forensic analysis completed.'));
    events.push(buildAudit(id, 'face_check_completed', 'system', minutesAgo(Math.max(ageMinutes - 11, 1), now), 'Face verification completed.'));
    events.push(buildAudit(id, 'cross_identity_completed', 'system', minutesAgo(Math.max(ageMinutes - 12, 1), now), 'Cross-identity indicator scan completed.'));
    events.push(buildAudit(id, 'evidence_generated', 'system', minutesAgo(Math.max(ageMinutes - 13, 1), now), 'Explainable evidence report generated.'));
  }
  if (isDecided) {
    const action: OfficerDecision['action'] =
      status === 'cleared' ? 'clear_close' : status === 'escalated' ? 'escalate' : pick(['mark_inconclusive', 'request_additional_document'] as const);
    const decidingOfficer = assignedOfficer ?? submittedBy;
    decision = {
      id: `${id}-decision`,
      caseId: id,
      action,
      rationale:
        action === 'clear_close'
          ? 'Extracted fields, validation checks and forensic signals were all consistent with a genuine document. No further action required.'
          : action === 'escalate'
            ? 'Multiple forensic and validation signals were inconsistent with a genuine document. Escalating for secondary specialist review.'
            : action === 'request_additional_document'
              ? 'Primary document alone was insufficient to resolve the flagged fields. Requesting a supporting document from the subject.'
              : 'Available evidence was mixed and did not clearly support either clearance or escalation at this time.',
      note: chance(0.4) ? 'Subject was cooperative during the interview.' : undefined,
      decidedBy: decidingOfficer,
      decidedAt: updatedAt.toISOString(),
      isDemoAction: true,
    };
    events.push(buildAudit(id, 'decision_made', decidingOfficer, updatedAt, `Decision recorded: ${decision.action.replace(/_/g, ' ')}.`));
    events.push(buildAudit(id, 'status_changed', 'system', updatedAt, `Case status changed to "${status.replace(/_/g, ' ')}".`));
  }

  events.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return {
    case: caseRecord,
    document,
    extractedFields,
    validationChecks,
    forensicFindings,
    faceComparison,
    relationshipIndicators,
    riskAssessment,
    pipeline,
    decision,
    auditEvents: events,
  };
}

function seedAll() {
  const now = new Date();
  const total = 30;
  for (let i = 0; i < total; i += 1) {
    const bundle = buildCase(now);
    bundles.set(bundle.case.id, bundle);
    caseList.push(bundle.case);
    globalAuditLog.push(...bundle.auditEvents);
  }
  caseList.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  globalAuditLog.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  // A dedicated, clearly-labelled record used only to demonstrate the
  // unauthorized-access UI state from Settings > Demo states.
  const restrictedCase: Case = {
    id: 'PRM-RESTRICTED-DEMO',
    status: 'needs_review',
    riskLevel: 'high',
    riskScore: 88,
    subjectInitials: 'X.X.',
    documentType: 'passport',
    checkpoint: 'Restricted access example',
    assignedOfficer: null,
    submittedBy: officers[0] as OfficerRef,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    tags: [],
    isDemoData: true,
  };
  caseList.unshift(restrictedCase);
}

seedAll();

// ---------------------------------------------------------------------------
// Accessors + demo mutation helpers used by the mock API layer
// ---------------------------------------------------------------------------
export function getBundle(caseId: string): CaseBundle | undefined {
  return bundles.get(caseId);
}

export function getAllCases(): Case[] {
  return caseList;
}

export function getGlobalAuditLog(): AuditEvent[] {
  return globalAuditLog;
}

export function updateCase(caseId: string, patch: Partial<Case>): Case | undefined {
  const bundle = bundles.get(caseId);
  if (!bundle) return undefined;
  bundle.case = { ...bundle.case, ...patch, updatedAt: new Date().toISOString() };
  const idx = caseList.findIndex((c) => c.id === caseId);
  if (idx >= 0) caseList[idx] = bundle.case;
  return bundle.case;
}

export function appendAudit(event: AuditEvent): void {
  globalAuditLog = [event, ...globalAuditLog];
  const bundle = bundles.get(event.caseId);
  if (bundle) bundle.auditEvents = [event, ...bundle.auditEvents];
}

export function setDecision(caseId: string, decision: OfficerDecision): void {
  const bundle = bundles.get(caseId);
  if (!bundle) return;
  bundle.decision = decision;
}

export function registerCase(bundle: CaseBundle): void {
  bundles.set(bundle.case.id, bundle);
  caseList.unshift(bundle.case);
  globalAuditLog = [...bundle.auditEvents, ...globalAuditLog];
}

export function computeDashboardSummary(): DashboardSummary {
  const cases = caseList.filter((c) => c.id !== 'PRM-RESTRICTED-DEMO');
  const awaitingReview = cases.filter((c) => ['new', 'in_analysis', 'needs_review'].includes(c.status)).length;
  const highRisk = cases.filter((c) => c.riskLevel === 'high' && !['cleared', 'closed'].includes(c.status)).length;
  const todayKey = new Date().toDateString();
  const clearedToday = cases.filter((c) => c.status === 'cleared' && new Date(c.updatedAt).toDateString() === todayKey).length;

  const decidedDurations = cases
    .map((c) => bundles.get(c.id))
    .filter((b): b is CaseBundle => Boolean(b && b.decision))
    .map((b) => (new Date(b.case.updatedAt).getTime() - new Date(b.case.createdAt).getTime()) / 60000);
  const averageReviewTimeMinutes =
    decidedDurations.length > 0
      ? Math.round(decidedDurations.reduce((sum, v) => sum + v, 0) / decidedDurations.length)
      : 0;

  return { awaitingReview, highRisk, clearedToday, averageReviewTimeMinutes };
}

export function computeCaseVolumeTrend(days = 14): CaseVolumePoint[] {
  const cases = caseList.filter((c) => c.id !== 'PRM-RESTRICTED-DEMO');
  const points: CaseVolumePoint[] = [];
  const now = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const dayKey = day.toDateString();
    const casesForDay = cases.filter((c) => new Date(c.createdAt).toDateString() === dayKey);
    points.push({
      date: day.toISOString(),
      totalCases: casesForDay.length,
      highRiskCases: casesForDay.filter((c) => c.riskLevel === 'high').length,
    });
  }
  return points;
}

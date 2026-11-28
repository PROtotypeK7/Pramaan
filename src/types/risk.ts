import type { RiskLevel } from './common';

export type RiskReasonWeight = 'minor' | 'moderate' | 'major';
export type RiskReasonSource = 'validation' | 'forensic' | 'face' | 'relationship';

export interface RiskReason {
  id: string;
  label: string;
  weight: RiskReasonWeight;
  sourceType: RiskReasonSource;
  sourceId: string;
}

export interface RiskAssessment {
  caseId: string;
  score: number;
  level: RiskLevel;
  confidenceContext: string;
  reasons: RiskReason[];
  generatedAt: string;
}

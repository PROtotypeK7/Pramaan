import type {
  CaseStatus,
  DocumentType,
  OfficerRef,
  RiskLevel,
} from './common';
import type { UploadedDocumentFile } from './document';

export interface Case {
  id: string;
  status: CaseStatus;
  riskLevel: RiskLevel;
  riskScore: number;
  subjectInitials: string;
  documentType: DocumentType;
  checkpoint: string;
  assignedOfficer: OfficerRef | null;
  submittedBy: OfficerRef;
  createdAt: string;
  updatedAt: string;
  tags: string[];
  /** Always true for this build; signals to the UI that data is not live. */
  isDemoData: true;
}

export interface CaseFilters {
  query?: string;
  riskLevel?: RiskLevel[];
  status?: CaseStatus[];
  documentType?: DocumentType[];
  checkpoint?: string[];
  assignedOfficerId?: string[];
  dateFrom?: string;
  dateTo?: string;
}

export interface ListCasesParams {
  filters?: CaseFilters;
  page?: number;
  pageSize?: number;
  sortKey?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface DashboardSummary {
  awaitingReview: number;
  highRisk: number;
  clearedToday: number;
  averageReviewTimeMinutes: number;
}

export interface CaseVolumePoint {
  date: string;
  totalCases: number;
  highRiskCases: number;
}

export interface NewScreeningInput {
  documentType: DocumentType;
  checkpoint: string;
  subjectInitials: string;
  files: UploadedDocumentFile[];
}

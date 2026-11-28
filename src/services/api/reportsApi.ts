import type { ApiResult, AuditEvent, Case, EvidenceReport, OfficerDecision, RiskAssessment } from '../../types';
import { mockReportsApi } from '../mock/mockReportsApi';

export interface CaseReportData {
  case: Case;
  riskAssessment: RiskAssessment;
  decision: OfficerDecision | null;
  evidenceReport: EvidenceReport;
  auditEvents: AuditEvent[];
}

export interface ReportsApi {
  listReportableCases(): Promise<ApiResult<Case[]>>;
  getReportData(caseId: string): Promise<ApiResult<CaseReportData>>;
}

export const reportsApi: ReportsApi = mockReportsApi;

import type {
  ApiResult,
  AuditEvent,
  Case,
  CaseVolumePoint,
  DashboardSummary,
  ListCasesParams,
  NewScreeningInput,
  OfficerRef,
  PaginatedResponse,
} from '../../types';
import { mockCasesApi } from '../mock/mockCasesApi';

export interface CasesApi {
  listCases(params: ListCasesParams): Promise<ApiResult<PaginatedResponse<Case>>>;
  getCase(caseId: string): Promise<ApiResult<Case>>;
  getDashboardSummary(): Promise<ApiResult<DashboardSummary>>;
  getCaseVolumeTrend(days?: number): Promise<ApiResult<CaseVolumePoint[]>>;
  getRecentActivity(limit: number): Promise<ApiResult<AuditEvent[]>>;
  getAssignedToMe(limit: number): Promise<ApiResult<Case[]>>;
  assignCase(caseId: string, officerId: string): Promise<ApiResult<Case>>;
  addCaseNote(caseId: string, note: string): Promise<ApiResult<AuditEvent>>;
  saveDraft(caseId: string): Promise<ApiResult<Case>>;
  beginReview(caseId: string): Promise<ApiResult<Case>>;
  createScreening(input: NewScreeningInput): Promise<ApiResult<Case>>;
  listCheckpoints(): Promise<ApiResult<string[]>>;
  listOfficers(): Promise<ApiResult<OfficerRef[]>>;
}

export const casesApi: CasesApi = mockCasesApi;

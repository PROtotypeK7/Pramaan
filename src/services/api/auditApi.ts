import type { ApiResult, AuditEvent, AuditEventType, PaginatedResponse } from '../../types';
import { mockAuditApi } from '../mock/mockAuditApi';

export interface AuditListParams {
  caseId?: string;
  types?: AuditEventType[];
  page?: number;
  pageSize?: number;
}

export interface AuditApi {
  listAuditEvents(params: AuditListParams): Promise<ApiResult<PaginatedResponse<AuditEvent>>>;
}

export const auditApi: AuditApi = mockAuditApi;

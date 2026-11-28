import type { ApiResult, AuditEvent, PaginatedResponse } from '../../types';
import type { AuditApi, AuditListParams } from '../api/auditApi';
import { getGlobalAuditLog } from './data/seed';
import { simulate } from './latency';

export const mockAuditApi: AuditApi = {
  async listAuditEvents(params: AuditListParams): Promise<ApiResult<PaginatedResponse<AuditEvent>>> {
    return simulate(() => {
      let events = getGlobalAuditLog();
      if (params.caseId) {
        events = events.filter((e) => e.caseId === params.caseId);
      }
      if (params.types && params.types.length > 0) {
        events = events.filter((e) => params.types!.includes(e.type));
      }
      const page = params.page ?? 1;
      const pageSize = params.pageSize ?? 20;
      const start = (page - 1) * pageSize;
      return {
        items: events.slice(start, start + pageSize),
        page,
        pageSize,
        totalItems: events.length,
        totalPages: Math.max(1, Math.ceil(events.length / pageSize)),
      };
    });
  },
};

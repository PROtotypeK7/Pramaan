import type { ApiResult, EvidenceReport } from '../../types';
import { mockEvidenceApi } from '../mock/mockEvidenceApi';

export interface EvidenceApi {
  getEvidenceReport(caseId: string): Promise<ApiResult<EvidenceReport>>;
}

export const evidenceApi: EvidenceApi = mockEvidenceApi;

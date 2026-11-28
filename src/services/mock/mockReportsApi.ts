import type { ApiResult } from '../../types';
import type { CaseReportData, ReportsApi } from '../api/reportsApi';
import { getAllCases, getBundle } from './data/seed';
import { mockEvidenceApi } from './mockEvidenceApi';
import { notFoundError, simulate, simulateError } from './latency';

const reportableStatuses = new Set(['needs_review', 'cleared', 'escalated', 'closed']);

export const mockReportsApi: ReportsApi = {
  async listReportableCases() {
    return simulate(() =>
      getAllCases().filter((c) => c.id !== 'PRM-RESTRICTED-DEMO' && reportableStatuses.has(c.status)),
    );
  },

  async getReportData(caseId): Promise<ApiResult<CaseReportData>> {
    const bundle = getBundle(caseId);
    if (!bundle) return simulateError<CaseReportData>(notFoundError());
    const evidenceResult = await mockEvidenceApi.getEvidenceReport(caseId);
    if (evidenceResult.status === 'error') return evidenceResult;
    return simulate(() => ({
      case: bundle.case,
      riskAssessment: bundle.riskAssessment,
      decision: bundle.decision,
      evidenceReport: evidenceResult.data,
      auditEvents: bundle.auditEvents,
    }));
  },
};

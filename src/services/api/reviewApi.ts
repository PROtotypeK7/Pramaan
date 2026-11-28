import type { ApiResult, DecisionInput, OfficerDecision, ReviewBundle } from '../../types';
import { mockReviewApi } from '../mock/mockReviewApi';

export interface ReviewApi {
  getReviewBundle(caseId: string): Promise<ApiResult<ReviewBundle>>;
  submitDecision(caseId: string, input: DecisionInput): Promise<ApiResult<OfficerDecision>>;
}

export const reviewApi: ReviewApi = mockReviewApi;

import type { ApiResult, OfficerProfile } from '../../types';
import { mockAuthApi } from '../mock/mockAuthApi';

/**
 * Contract a real backend must satisfy. Swap the `authApi` export below
 * for a fetch-based implementation once VITE_API_BASE_URL points at a
 * live service — no page or component needs to change.
 */
export interface AuthApi {
  signIn(): Promise<ApiResult<OfficerProfile>>;
  signOut(): Promise<ApiResult<null>>;
  getCurrentOfficer(): Promise<ApiResult<OfficerProfile>>;
}

export const authApi: AuthApi = mockAuthApi;

import type { ApiResult, OfficerProfile } from '../../types';
import type { AuthApi } from '../api/authApi';
import { currentOfficer } from './data/seed';
import { simulate } from './latency';

export const mockAuthApi: AuthApi = {
  async signIn(): Promise<ApiResult<OfficerProfile>> {
    return simulate(() => currentOfficer, { latencyMs: 700 });
  },
  async signOut(): Promise<ApiResult<null>> {
    return simulate(() => null, { latencyMs: 200 });
  },
  async getCurrentOfficer(): Promise<ApiResult<OfficerProfile>> {
    return simulate(() => currentOfficer, { latencyMs: 200 });
  },
};

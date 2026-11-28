import type { OfficerRef } from './common';

export interface OfficerProfile extends OfficerRef {
  email: string;
  role: string;
  checkpoint: string;
  unit: string;
}

export interface SessionState {
  isAuthenticated: boolean;
  officer: OfficerProfile | null;
}

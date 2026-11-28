/**
 * Shared primitive types used across all domain contracts.
 * Keep this file free of feature-specific concerns.
 */

export type RiskLevel = 'low' | 'medium' | 'high';

export type CaseStatus =
  | 'new'
  | 'in_analysis'
  | 'needs_review'
  | 'cleared'
  | 'escalated'
  | 'closed';

export type Severity = 'info' | 'low' | 'medium' | 'high';

export type ConfidenceLevel = 'low' | 'medium' | 'high';

export type DocumentType =
  | 'passport'
  | 'national_id'
  | 'drivers_license'
  | 'visa'
  | 'residence_permit';

/** Percentage-based bounding box, relative to the document image (0-100). */
export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OfficerRef {
  id: string;
  name: string;
  badgeId: string;
  initials: string;
}

/** Generic paginated API envelope. */
export interface PaginatedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

export interface ApiError {
  code:
    | 'network_offline'
    | 'server_error'
    | 'not_found'
    | 'unauthorized'
    | 'validation_error';
  message: string;
  retryable: boolean;
}

/** Every service call resolves to this discriminated union instead of throwing. */
export type ApiResult<T> =
  | { status: 'success'; data: T }
  | { status: 'error'; error: ApiError };

export interface SortState {
  key: string;
  direction: 'asc' | 'desc';
}

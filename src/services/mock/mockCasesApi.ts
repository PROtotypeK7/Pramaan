import type {
  ApiResult,
  AuditEvent,
  Case,
  CaseVolumePoint,
  DashboardSummary,
  ListCasesParams,
  NewScreeningInput,
  PaginatedResponse,
} from '../../types';
import type { CasesApi } from '../api/casesApi';
import { generateId } from '../../utils/id';
import {
  appendAudit,
  checkpoints,
  computeCaseVolumeTrend,
  computeDashboardSummary,
  currentOfficer,
  getAllCases,
  getBundle,
  getGlobalAuditLog,
  officers,
  registerCase,
  updateCase,
} from './data/seed';
import { notFoundError, simulate, simulateError, unauthorizedError, validationError } from './latency';
import type { CaseBundle } from './data/seed';

function applyFilters(cases: Case[], params: ListCasesParams): Case[] {
  const f = params.filters;
  let result = cases.filter((c) => c.id !== 'PRM-RESTRICTED-DEMO');
  if (!f) return result;

  if (f.query && f.query.trim().length > 0) {
    const q = f.query.trim().toLowerCase();
    result = result.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.subjectInitials.toLowerCase().includes(q) ||
        c.checkpoint.toLowerCase().includes(q),
    );
  }
  if (f.riskLevel && f.riskLevel.length > 0) {
    result = result.filter((c) => f.riskLevel!.includes(c.riskLevel));
  }
  if (f.status && f.status.length > 0) {
    result = result.filter((c) => f.status!.includes(c.status));
  }
  if (f.documentType && f.documentType.length > 0) {
    result = result.filter((c) => f.documentType!.includes(c.documentType));
  }
  if (f.checkpoint && f.checkpoint.length > 0) {
    result = result.filter((c) => f.checkpoint!.includes(c.checkpoint));
  }
  if (f.assignedOfficerId && f.assignedOfficerId.length > 0) {
    result = result.filter((c) => c.assignedOfficer && f.assignedOfficerId!.includes(c.assignedOfficer.id));
  }
  if (f.dateFrom) {
    const from = new Date(f.dateFrom).getTime();
    result = result.filter((c) => new Date(c.createdAt).getTime() >= from);
  }
  if (f.dateTo) {
    const to = new Date(f.dateTo).getTime();
    result = result.filter((c) => new Date(c.createdAt).getTime() <= to);
  }
  return result;
}

function applySort(cases: Case[], sortKey?: string, direction: 'asc' | 'desc' = 'desc'): Case[] {
  if (!sortKey) return cases;
  const sorted = [...cases].sort((a, b) => {
    let comparison = 0;
    switch (sortKey) {
      case 'id':
        comparison = a.id.localeCompare(b.id);
        break;
      case 'riskScore':
        comparison = a.riskScore - b.riskScore;
        break;
      case 'status':
        comparison = a.status.localeCompare(b.status);
        break;
      case 'checkpoint':
        comparison = a.checkpoint.localeCompare(b.checkpoint);
        break;
      case 'updatedAt':
      default:
        comparison = new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
    }
    return direction === 'asc' ? comparison : -comparison;
  });
  return sorted;
}

export const mockCasesApi: CasesApi = {
  async listCases(params) {
    return simulate<PaginatedResponse<Case>>(() => {
      const filtered = applySort(applyFilters(getAllCases(), params), params.sortKey, params.sortDirection ?? 'desc');
      const page = params.page ?? 1;
      const pageSize = params.pageSize ?? 10;
      const start = (page - 1) * pageSize;
      const items = filtered.slice(start, start + pageSize);
      return {
        items,
        page,
        pageSize,
        totalItems: filtered.length,
        totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
      };
    });
  },

  async getCase(caseId) {
    if (caseId === 'PRM-RESTRICTED-DEMO') {
      return simulateError<Case>(unauthorizedError());
    }
    const bundle = getBundle(caseId);
    if (!bundle) {
      return simulateError<Case>(notFoundError(`No case found with ID ${caseId}.`));
    }
    return simulate(() => bundle.case);
  },

  async getDashboardSummary(): Promise<ApiResult<DashboardSummary>> {
    return simulate(() => computeDashboardSummary());
  },

  async getCaseVolumeTrend(days = 14): Promise<ApiResult<CaseVolumePoint[]>> {
    return simulate(() => computeCaseVolumeTrend(days));
  },

  async getRecentActivity(limit): Promise<ApiResult<AuditEvent[]>> {
    return simulate(() => getGlobalAuditLog().slice(0, limit));
  },

  async getAssignedToMe(limit): Promise<ApiResult<Case[]>> {
    return simulate(() =>
      getAllCases()
        .filter((c) => c.id !== 'PRM-RESTRICTED-DEMO' && c.assignedOfficer?.id === currentOfficer.id)
        .slice(0, limit),
    );
  },

  async assignCase(caseId, officerId) {
    const officer = officers.find((o) => o.id === officerId) ?? currentOfficer;
    const updated = updateCase(caseId, { assignedOfficer: officer });
    if (!updated) {
      return simulateError<Case>(notFoundError());
    }
    return simulate(() => {
      appendAudit({
        id: generateId('evt'),
        caseId,
        type: 'case_assigned',
        actor: currentOfficer,
        timestamp: new Date().toISOString(),
        description: `Assigned to ${officer.name} (demo action, local only).`,
        isDemoEvent: true,
      });
      return updated;
    });
  },

  async addCaseNote(caseId, note) {
    if (note.trim().length === 0) {
      return { status: 'error', error: validationError('Note cannot be empty.') };
    }
    const bundle = getBundle(caseId);
    if (!bundle) {
      return { status: 'error', error: notFoundError() };
    }
    return simulate(() => {
      const event: AuditEvent = {
        id: generateId('evt'),
        caseId,
        type: 'note_added',
        actor: currentOfficer,
        timestamp: new Date().toISOString(),
        description: note.trim(),
        isDemoEvent: true,
      };
      appendAudit(event);
      updateCase(caseId, {});
      return event;
    });
  },

  async saveDraft(caseId) {
    const updated = updateCase(caseId, {});
    if (!updated) return { status: 'error', error: notFoundError() };
    return simulate(() => {
      appendAudit({
        id: generateId('evt'),
        caseId,
        type: 'draft_saved',
        actor: currentOfficer,
        timestamp: new Date().toISOString(),
        description: 'Progress saved as a draft (demo action, local only).',
        isDemoEvent: true,
      });
      return updated;
    });
  },

  async beginReview(caseId) {
    const bundle = getBundle(caseId);
    if (!bundle) return { status: 'error', error: notFoundError() };
    const updated = updateCase(caseId, {
      status: bundle.case.status === 'new' ? 'in_analysis' : bundle.case.status,
      assignedOfficer: bundle.case.assignedOfficer ?? currentOfficer,
    });
    return simulate(() => {
      appendAudit({
        id: generateId('evt'),
        caseId,
        type: 'review_started',
        actor: currentOfficer,
        timestamp: new Date().toISOString(),
        description: 'Officer review started.',
        isDemoEvent: true,
      });
      return updated as Case;
    });
  },

  async createScreening(input: NewScreeningInput) {
    return simulate(() => {
      const now = new Date();
      const id = `PRM-${now.getFullYear()}-${String(Math.floor(Math.random() * 900000) + 100000)}`;
      const newCase: Case = {
        id,
        status: 'new',
        riskLevel: 'low',
        riskScore: 0,
        subjectInitials: input.subjectInitials || 'N.A.',
        documentType: input.documentType,
        checkpoint: input.checkpoint,
        assignedOfficer: currentOfficer,
        submittedBy: currentOfficer,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        tags: [],
        isDemoData: true,
      };
      const bundle: CaseBundle = {
        case: newCase,
        document: {
          id: `${id}-doc`,
          caseId: id,
          documentType: input.documentType,
          issuingAuthority: input.files.length > 0 ? 'Pending verification' : 'Pending upload',
          sides: input.files.map((f, i) => ({
            id: `${id}-side-${i}`,
            label: f.side,
            captureQuality: f.width >= 1000 ? 'good' : f.width >= 600 ? 'fair' : 'poor',
            width: f.width,
            height: f.height,
          })),
          uploadedAt: now.toISOString(),
          uploadedBy: currentOfficer,
        },
        extractedFields: [],
        validationChecks: [],
        forensicFindings: [],
        faceComparison: {
          id: `${id}-face`,
          caseId: id,
          documentPhotoRegion: { x: 8, y: 18, width: 26, height: 34 },
          livePhotoAvailable: false,
          similarityScore: 0,
          outcome: 'insufficient_data',
          notes: 'Pipeline has not run yet.',
        },
        relationshipIndicators: [],
        riskAssessment: {
          caseId: id,
          score: 0,
          level: 'low',
          confidenceContext: 'Pipeline has not run yet.',
          reasons: [],
          generatedAt: now.toISOString(),
        },
        pipeline: [
          { key: 'upload', label: 'Document upload', status: input.files.length > 0 ? 'complete' : 'pending' },
          { key: 'ocr', label: 'OCR extraction', status: 'pending' },
          { key: 'validation', label: 'Document validation', status: 'pending' },
          { key: 'forensics', label: 'Pixel-level forensics', status: 'pending' },
          { key: 'face', label: 'Face verification', status: 'pending' },
          { key: 'cross_identity', label: 'Cross-identity indicators', status: 'pending' },
          { key: 'evidence', label: 'Evidence report', status: 'pending' },
          { key: 'decision', label: 'Officer decision', status: 'pending' },
        ],
        decision: null,
        auditEvents: [
          {
            id: generateId('evt'),
            caseId: id,
            type: 'case_created',
            actor: currentOfficer,
            timestamp: now.toISOString(),
            description: `New screening started at ${input.checkpoint} (demo action, local only).`,
            isDemoEvent: true,
          },
        ],
      };
      registerCase(bundle);
      return newCase;
    });
  },

  async listCheckpoints() {
    return simulate(() => checkpoints);
  },

  async listOfficers() {
    return simulate(() => officers);
  },
};

import { AlertCircle, CheckCircle2, HelpCircle, XCircle } from 'lucide-react';
import type { ExtractedField, FieldStatus, ValidationCheck } from '../../types';
import { ConfidenceBadge, Tooltip } from '../../components/ui/primitives';
import { cn } from '../../utils/cn';

const fieldStatusMeta: Record<FieldStatus, { label: string; icon: typeof CheckCircle2; classes: string }> = {
  match: { label: 'Matches expected pattern', icon: CheckCircle2, classes: 'border-border bg-white' },
  mismatch: { label: 'Does not match expected pattern', icon: XCircle, classes: 'border-danger-50 bg-danger-50' },
  low_confidence: { label: 'Low extraction confidence', icon: AlertCircle, classes: 'border-warning-50 bg-warning-50' },
  unreadable: { label: 'Could not be read reliably', icon: HelpCircle, classes: 'border-warning-50 bg-warning-50' },
};

const checkResultMeta: Record<ValidationCheck['result'], { label: string; icon: typeof CheckCircle2; classes: string }> = {
  passed: { label: 'Passed', icon: CheckCircle2, classes: 'text-success' },
  needs_review: { label: 'Needs review', icon: AlertCircle, classes: 'text-warning' },
  failed: { label: 'Failed', icon: XCircle, classes: 'text-danger' },
};

export function ExtractedFieldsPanel({ fields, checks }: { fields: ExtractedField[]; checks: ValidationCheck[] }) {
  if (fields.length === 0) {
    return (
      <div>
        <h2 className="mb-3 font-semibold text-navy">Extracted fields</h2>
        <p className="text-sm text-slate-500">OCR extraction has not run for this case yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-3 font-semibold text-navy">Extracted fields</h2>
        <ul className="space-y-2.5">
          {fields.map((field) => {
            const meta = fieldStatusMeta[field.status];
            const Icon = meta.icon;
            return (
              <li key={field.id} className={cn('rounded-md border p-3', meta.classes)}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500">{field.label}</p>
                    <p className="truncate text-sm font-medium text-navy">{field.value || '—'}</p>
                  </div>
                  <Tooltip label={meta.label}>
                    <Icon
                      className={cn(
                        'h-4 w-4',
                        field.status === 'match' && 'text-success',
                        field.status === 'mismatch' && 'text-danger',
                        (field.status === 'low_confidence' || field.status === 'unreadable') && 'text-warning',
                      )}
                      aria-hidden="true"
                    />
                  </Tooltip>
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <ConfidenceBadge level={field.confidence} />
                  {field.expectedFormatHint && (
                    <span className="text-xs text-slate-500">Expected: {field.expectedFormatHint}</span>
                  )}
                </div>
                {field.note && <p className="mt-1.5 text-xs text-slate-600">{field.note}</p>}
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h2 className="mb-3 font-semibold text-navy">Document validation</h2>
        <ul className="space-y-2">
          {checks.map((check) => {
            const meta = checkResultMeta[check.result];
            const Icon = meta.icon;
            return (
              <li key={check.id} className="flex items-start gap-2.5 rounded-md border border-border p-3">
                <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', meta.classes)} aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-navy">
                    <Tooltip label={check.description}>{check.name}</Tooltip>
                  </p>
                  <p className={cn('text-xs', meta.classes)}>{meta.label}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

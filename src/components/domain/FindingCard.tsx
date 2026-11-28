import { useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import type { ConfidenceLevel, Severity } from '../../types';
import { ConfidenceBadge, SeverityBadge } from '../ui/primitives';
import { cn } from '../../utils/cn';

export interface FindingCardData {
  id: string;
  title: string;
  severity: Severity;
  confidence: ConfidenceLevel;
  regionOrField: string;
  summary: string;
  whyFlagged: string;
  evidence: string[];
}

export function FindingCard({ finding }: { finding: FindingCardData }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="rounded-lg border border-border bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h3 className="font-medium text-navy">{finding.title}</h3>
        <div className="flex flex-wrap gap-2">
          <SeverityBadge severity={finding.severity} />
          <ConfidenceBadge level={finding.confidence} />
        </div>
      </div>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
        {finding.regionOrField}
      </p>
      <p className="mt-2 text-sm text-slate-600">{finding.summary}</p>

      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-action-600 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
      >
        <ChevronDown className={cn('h-4 w-4 transition-transform duration-200', expanded && 'rotate-180')} aria-hidden="true" />
        {expanded ? 'Hide details' : 'Why this was flagged'}
      </button>

      {expanded && (
        <div className="mt-3 space-y-2 border-t border-border pt-3 text-sm">
          <p className="text-slate-600">{finding.whyFlagged}</p>
          {finding.evidence.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-normal text-slate-400">Supporting evidence</p>
              <ul className="mt-1 list-inside list-disc space-y-1 text-slate-600">
                {finding.evidence.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

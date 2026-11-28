import { AlertTriangle, Check, Loader2 } from 'lucide-react';
import type { PipelineStage } from '../../types';
import { cn } from '../../utils/cn';

const statusStyles: Record<PipelineStage['status'], string> = {
  complete: 'bg-success text-white border-success',
  in_progress: 'bg-action text-white border-action',
  attention: 'bg-warning text-white border-warning',
  pending: 'bg-white text-slate-400 border-border',
};

function StageIcon({ status }: { status: PipelineStage['status'] }) {
  if (status === 'complete') return <Check className="h-3.5 w-3.5" aria-hidden="true" />;
  if (status === 'in_progress') return <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden="true" />;
  if (status === 'attention') return <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  return <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />;
}

const statusText: Record<PipelineStage['status'], string> = {
  complete: 'Complete',
  in_progress: 'In progress',
  attention: 'Needs attention',
  pending: 'Pending',
};

export function PipelineStatus({ stages, compact = false }: { stages: PipelineStage[]; compact?: boolean }) {
  return (
    <ol className={cn('flex', compact ? 'flex-col gap-2' : 'flex-wrap items-start gap-x-1 gap-y-4')} aria-label="Review pipeline progress">
      {stages.map((stage, i) => (
        <li key={stage.key} className={cn('flex', compact ? 'items-center gap-2' : 'min-w-[92px] flex-col items-center gap-1.5 px-1 text-center')}>
          <span
            className={cn(
              'flex shrink-0 items-center justify-center rounded-full border',
              compact ? 'h-6 w-6' : 'h-8 w-8',
              statusStyles[stage.status],
            )}
            title={statusText[stage.status]}
          >
            <StageIcon status={stage.status} />
          </span>
          <span className={cn('text-xs', compact ? 'text-left text-slate-700' : 'text-slate-600')}>
            {stage.label}
            <span className="sr-only"> — {statusText[stage.status]}</span>
          </span>
          {!compact && i < stages.length - 1 && <span className="sr-only">, then</span>}
        </li>
      ))}
    </ol>
  );
}

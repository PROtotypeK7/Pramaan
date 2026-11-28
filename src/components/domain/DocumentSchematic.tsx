import { User } from 'lucide-react';
import type { BoundingBox, DocumentType, Severity } from '../../types';
import { documentTypeLabel } from '../../utils/formatters';
import { cn } from '../../utils/cn';

export interface SchematicHighlight {
  id: string;
  box: BoundingBox;
  severity: Severity;
  label: string;
}

const severityFill: Record<Severity, string> = {
  info: 'rgba(36,105,168,0.16)',
  low: 'rgba(24,121,78,0.18)',
  medium: 'rgba(168,93,0,0.2)',
  high: 'rgba(180,35,24,0.22)',
};

const severityStroke: Record<Severity, string> = {
  info: '#2469A8',
  low: '#18794E',
  medium: '#A85D00',
  high: '#B42318',
};

const textLineYs = [20, 30, 38, 46, 54, 62];

export function DocumentSchematic({
  sideLabel,
  documentType,
  highlights = [],
  showHighlights,
  zoom = 1,
  rotation = 0,
  title,
}: {
  sideLabel: string;
  documentType: DocumentType;
  highlights?: SchematicHighlight[];
  showHighlights: boolean;
  zoom?: number;
  rotation?: number;
  title: string;
}) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="w-full overflow-hidden rounded-md border border-border bg-slate-50" style={{ aspectRatio: '16 / 10' }}>
        <div
          className="flex h-full w-full items-center justify-center transition-transform duration-200"
          style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
        >
          <svg viewBox="0 0 100 62" className="w-[92%]" role="img" aria-label={`${title} — schematic representation, ${sideLabel}`}>
            <rect x="0.5" y="0.5" width="99" height="61" rx="3" fill="white" stroke="#16395B" strokeWidth="0.8" />
            <text x="8" y="8" fontSize="3.4" fill="#16395B" fontWeight={600}>
              {documentTypeLabel(documentType)} · {sideLabel}
            </text>

            {/* Photo region */}
            <rect x="8" y="18" width="26" height="34" rx="1.5" fill="#EEF2F6" stroke="#2469A8" strokeWidth="0.6" />
            <foreignObject x="14" y="26" width="14" height="14">
              <div className="flex h-full w-full items-center justify-center text-navy/40">
                <User className="h-5 w-5" aria-hidden="true" />
              </div>
            </foreignObject>

            {/* Text field lines */}
            {textLineYs.map((y, i) => (
              <rect key={y} x="36" y={y} width={i === 3 ? '20' : '46'} height="3.6" rx="0.8" fill="#D9E2EC" />
            ))}

            {/* MRZ / QR band */}
            <rect x="8" y="70" width="84" height="16" rx="1.5" fill="#F5F7FA" stroke="#D9E2EC" strokeWidth="0.5" />
            {documentType === 'passport' ? (
              [0, 1].map((row) => (
                <rect key={row} x="11" y={73 + row * 6} width="78" height="3.2" rx="0.4" fill="#D9E2EC" />
              ))
            ) : (
              <g fill="#D9E2EC">
                {Array.from({ length: 6 }).map((_, r) =>
                  Array.from({ length: 6 }).map((_, c) => (
                    <rect key={`${r}-${c}`} x={12 + c * 3.2} y={73 + r * 2} width="2.4" height="1.4" opacity={(r + c) % 2 === 0 ? 1 : 0.3} />
                  )),
                )}
              </g>
            )}

            {/* Forensic overlay highlights */}
            {showHighlights &&
              highlights.map((h) => (
                <rect
                  key={h.id}
                  x={h.box.x}
                  y={h.box.y}
                  width={h.box.width}
                  height={h.box.height}
                  rx="1"
                  fill={severityFill[h.severity]}
                  stroke={severityStroke[h.severity]}
                  strokeDasharray="1.6 1.2"
                  strokeWidth="0.7"
                >
                  <title>{h.label}</title>
                </rect>
              ))}
          </svg>
        </div>
      </div>

      {showHighlights && highlights.length > 0 && (
        <ul className="w-full space-y-1.5">
          {highlights.map((h) => (
            <li key={h.id} className="flex items-center gap-2 text-xs text-slate-600">
              <span
                className={cn('h-2.5 w-2.5 shrink-0 rounded-sm border')}
                style={{ backgroundColor: severityFill[h.severity], borderColor: severityStroke[h.severity] }}
                aria-hidden="true"
              />
              {h.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

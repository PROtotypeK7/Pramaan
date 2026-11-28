import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import type { RelationshipIndicator } from '../../types';
import { ConfidenceBadge } from '../../components/ui/primitives';

const indicatorLabels: Record<RelationshipIndicator['indicatorType'], string> = {
  possible_duplicate_face: 'Possible duplicate face',
  shared_contact: 'Shared contact',
  shared_address: 'Shared address',
  shared_document_number_pattern: 'Similar document number pattern',
};

export function RelationshipGraph({
  caseId,
  subjectInitials,
  indicators,
}: {
  caseId: string;
  subjectInitials: string;
  indicators: RelationshipIndicator[];
}) {
  const centerX = 150;
  const centerY = 120;
  const radius = 85;
  const positions = indicators.map((_, i) => {
    const angle = (2 * Math.PI * i) / indicators.length - Math.PI / 2;
    return { x: centerX + radius * Math.cos(angle), y: centerY + radius * Math.sin(angle) };
  });

  return (
    <div>
      <svg viewBox="0 0 300 240" role="img" aria-label="Identity relationship diagram" className="w-full max-w-lg">
        {indicators.map((indicator, i) => {
          const pos = positions[i];
          if (!pos) return null;
          const midX = (centerX + pos.x) / 2;
          const midY = (centerY + pos.y) / 2;
          return (
            <g key={indicator.id}>
              <line x1={centerX} y1={centerY} x2={pos.x} y2={pos.y} stroke="#D9E2EC" strokeWidth="1.5" />
              <rect x={midX - 46} y={midY - 10} width="92" height="20" rx="4" fill="white" stroke="#D9E2EC" />
              <text x={midX} y={midY + 4} fontSize="7.5" textAnchor="middle" fill="#16395B">
                {indicatorLabels[indicator.indicatorType]}
              </text>
            </g>
          );
        })}

        {/* Center node — the current case */}
        <circle cx={centerX} cy={centerY} r="28" fill="#16395B" />
        <text x={centerX} y={centerY - 2} fontSize="9" fontWeight={600} textAnchor="middle" fill="white">
          {subjectInitials}
        </text>
        <text x={centerX} y={centerY + 10} fontSize="6" textAnchor="middle" fill="#D9E2EC">
          this case
        </text>

        {/* Related nodes */}
        {indicators.map((indicator, i) => {
          const pos = positions[i];
          if (!pos) return null;
          return (
            <g key={`${indicator.id}-node`}>
              <circle cx={pos.x} cy={pos.y} r="22" fill="#2469A8" />
              <text x={pos.x} y={pos.y - 2} fontSize="8" fontWeight={600} textAnchor="middle" fill="white">
                {indicator.relatedSubjectInitials}
              </text>
              <text x={pos.x} y={pos.y + 9} fontSize="5.5" textAnchor="middle" fill="#EAF2F8">
                {indicator.relatedCaseId.replace('PRM-', '')}
              </text>
            </g>
          );
        })}
      </svg>

      <ul className="mt-4 space-y-3">
        {indicators.map((indicator) => (
          <li key={indicator.id} className="flex flex-col gap-1 rounded-md border border-border p-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-navy">{indicatorLabels[indicator.indicatorType]}</p>
              <p className="text-sm text-slate-600">{indicator.description}</p>
              <Link to={`/cases/${indicator.relatedCaseId}`} className="text-xs font-medium text-action-600 hover:underline">
                View related case {indicator.relatedCaseId}
              </Link>
            </div>
            <ConfidenceBadge level={indicator.confidence} />
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-start gap-2 rounded-md bg-navy-50 p-3 text-xs leading-relaxed text-navy">
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Relationship indicators require officer verification and do not establish identity or wrongdoing.
      </p>
    </div>
  );
}

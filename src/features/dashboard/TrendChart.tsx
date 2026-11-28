import type { CaseVolumePoint } from '../../types';
import { formatDate } from '../../utils/formatters';

const CHART_HEIGHT = 160;
const BAR_GAP = 4;

export function TrendChart({ points }: { points: CaseVolumePoint[] }) {
  const maxTotal = Math.max(...points.map((p) => p.totalCases), 1);
  const barWidth = 100 / points.length - BAR_GAP / 10;
  const totalCases = points.reduce((sum, p) => sum + p.totalCases, 0);
  const totalHighRisk = points.reduce((sum, p) => sum + p.highRiskCases, 0);

  return (
    <div>
      <div className="mb-3 flex items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-action" aria-hidden="true" />
          Total screenings
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-danger" aria-hidden="true" />
          High risk
        </span>
      </div>

      <svg
        viewBox={`0 0 100 ${CHART_HEIGHT / 10}`}
        role="img"
        aria-label={`Case volume over the last ${points.length} days: ${totalCases} total screenings, ${totalHighRisk} high risk.`}
        className="w-full"
        preserveAspectRatio="none"
        style={{ height: CHART_HEIGHT }}
      >
        {points.map((point, i) => {
          const x = i * (100 / points.length) + BAR_GAP / 20;
          const totalHeight = (point.totalCases / maxTotal) * (CHART_HEIGHT / 10 - 4);
          const highRiskHeight = (point.highRiskCases / maxTotal) * (CHART_HEIGHT / 10 - 4);
          const y = CHART_HEIGHT / 10 - 2 - totalHeight;
          const highRiskY = CHART_HEIGHT / 10 - 2 - highRiskHeight;
          return (
            <g key={point.date}>
              <rect x={x} y={y} width={barWidth} height={totalHeight} rx="0.4" fill="#2469A8" opacity={0.85}>
                <title>
                  {formatDate(point.date)}: {point.totalCases} total, {point.highRiskCases} high risk
                </title>
              </rect>
              {point.highRiskCases > 0 && (
                <rect x={x} y={highRiskY} width={barWidth} height={highRiskHeight} rx="0.4" fill="#B42318" />
              )}
            </g>
          );
        })}
      </svg>

      <div className="mt-1 flex text-[10px] text-slate-400">
        {points.map((point, i) => (
          <span key={point.date} style={{ width: `${100 / points.length}%` }} className="truncate text-center">
            {i % 2 === 0 ? formatDate(point.date).slice(0, 6) : ''}
          </span>
        ))}
      </div>

      <details className="mt-3">
        <summary className="cursor-pointer text-xs font-medium text-action-600">View data as a table</summary>
        <table className="mt-2 w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400">
              <th scope="col" className="py-1 font-medium">
                Date
              </th>
              <th scope="col" className="py-1 font-medium">
                Total
              </th>
              <th scope="col" className="py-1 font-medium">
                High risk
              </th>
            </tr>
          </thead>
          <tbody>
            {points.map((point) => (
              <tr key={point.date} className="border-t border-border">
                <td className="py-1 text-slate-600">{formatDate(point.date)}</td>
                <td className="py-1 text-slate-600">{point.totalCases}</td>
                <td className="py-1 text-slate-600">{point.highRiskCases}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}

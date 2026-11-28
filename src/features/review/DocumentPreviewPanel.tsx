import { useState } from 'react';
import { Maximize2, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import type { DocumentRecord, DocumentType } from '../../types';
import { DocumentSchematic } from '../../components/domain/DocumentSchematic';
import type { SchematicHighlight } from '../../components/domain/DocumentSchematic';
import { cn } from '../../utils/cn';
import { Tooltip } from '../../components/ui/primitives';

const sideLabels: Record<string, string> = {
  front: 'Front',
  back: 'Back',
  data_page: 'Data page',
  photo_page: 'Photo page',
};

export function DocumentPreviewPanel({
  document,
  documentType,
  highlights,
  caseId,
}: {
  document: DocumentRecord;
  documentType: DocumentType;
  highlights: SchematicHighlight[];
  caseId: string;
}) {
  const [sideIndex, setSideIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [overlayOn, setOverlayOn] = useState(true);

  const activeSide = document.sides[sideIndex];

  return (
    <div className="flex h-full flex-col">
      <h2 className="mb-3 font-semibold text-navy">Document preview</h2>

      {document.sides.length === 0 ? (
        <p className="text-sm text-slate-500">No document images have been uploaded yet.</p>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 rounded-md border border-border bg-white p-1">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                aria-label="Zoom out"
                className="rounded p-1.5 text-slate-500 hover:bg-navy-50 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              >
                <ZoomOut className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="w-10 text-center text-xs text-slate-500" aria-live="polite">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))}
                aria-label="Zoom in"
                className="rounded p-1.5 text-slate-500 hover:bg-navy-50 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setRotation((r) => (r + 90) % 360)}
              aria-label="Rotate document"
              className="rounded-md border border-border bg-white p-2 text-slate-500 hover:bg-navy-50 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <RotateCw className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setRotation(0);
              }}
              aria-label="Fit to screen"
              className="rounded-md border border-border bg-white p-2 text-slate-500 hover:bg-navy-50 hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <DocumentSchematic
            title={caseId}
            sideLabel={activeSide ? (sideLabels[activeSide.label] ?? activeSide.label) : 'Front'}
            documentType={documentType}
            highlights={highlights}
            showHighlights={overlayOn}
            zoom={zoom}
            rotation={rotation}
          />

          <div className="mt-4 flex items-center justify-between">
            <div className="flex gap-2" role="tablist" aria-label="Document page selector">
              {document.sides.map((side, i) => (
                <button
                  key={side.id}
                  role="tab"
                  aria-selected={sideIndex === i}
                  onClick={() => setSideIndex(i)}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action',
                    sideIndex === i ? 'border-action bg-action-50 text-action-600' : 'border-border bg-white text-slate-600 hover:bg-navy-50',
                  )}
                >
                  {sideLabels[side.label] ?? side.label}
                </button>
              ))}
            </div>
          </div>

          <label className="mt-4 flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={overlayOn}
              onChange={(e) => setOverlayOn(e.target.checked)}
              className="h-4 w-4 rounded border-slate-400 text-action focus-visible:ring-2 focus-visible:ring-action"
            />
            <Tooltip label="Highlights regions flagged by pixel-level forensic analysis. This is a simulated overlay for this prototype.">
              Show forensic overlay (simulated)
            </Tooltip>
          </label>
        </>
      )}
    </div>
  );
}

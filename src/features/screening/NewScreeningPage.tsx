import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent, DragEvent, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { FilePlus2, FileText, UploadCloud, X } from 'lucide-react';
import { Button, Card } from '../../components/ui/primitives';
import { useAsync } from '../../hooks/useAsync';
import { casesApi } from '../../services/api/casesApi';
import type { DocumentSideLabel, DocumentType } from '../../types';
import { documentTypeLabel, formatFileSize } from '../../utils/formatters';
import { generateId } from '../../utils/id';
import { cn } from '../../utils/cn';

const documentTypes: DocumentType[] = ['passport', 'national_id', 'drivers_license', 'visa', 'residence_permit'];

const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const ACCEPTED_HINT = 'JPG, PNG, WEBP or PDF';
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MAX_FILES = 4;

const sideLabelText: Record<DocumentSideLabel, string> = {
  front: 'Front',
  back: 'Back',
  data_page: 'Data page',
  photo_page: 'Photo page',
};

function defaultSideForIndex(index: number, documentType: DocumentType | ''): DocumentSideLabel {
  if (documentType === 'passport') {
    return index === 0 ? 'data_page' : index === 1 ? 'photo_page' : 'back';
  }
  if (index === 0) return 'front';
  if (index === 1) return 'back';
  return 'photo_page';
}

function readImageDimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error('Could not read image dimensions.'));
    img.src = url;
  });
}

interface UploadedFileEntry {
  id: string;
  file: File;
  side: DocumentSideLabel;
  previewUrl: string;
  isImage: boolean;
  width: number;
  height: number;
}

interface FormErrors {
  documentType?: string;
  checkpoint?: string;
  subjectInitials?: string;
  files?: string;
}

export function NewScreeningPage() {
  const navigate = useNavigate();
  const { data: checkpoints } = useAsync(() => casesApi.listCheckpoints(), []);

  const [documentType, setDocumentType] = useState<DocumentType | ''>('');
  const [checkpoint, setCheckpoint] = useState('');
  const [subjectInitials, setSubjectInitials] = useState('');
  const [files, setFiles] = useState<UploadedFileEntry[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const filesRef = useRef<UploadedFileEntry[]>([]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  // Revoke any remaining object URLs when the page unmounts, so previews
  // don't leak memory once the officer navigates away.
  useEffect(() => {
    return () => {
      filesRef.current.forEach((entry) => {
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl);
      });
    };
  }, []);

  async function addFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    const accepted: UploadedFileEntry[] = [];
    let latestError: string | null = null;

    for (const file of incoming) {
      if (files.length + accepted.length >= MAX_FILES) {
        latestError = `You can attach up to ${MAX_FILES} pages per screening.`;
        break;
      }
      if (!ACCEPTED_MIME_TYPES.includes(file.type)) {
        latestError = `"${file.name}" isn't a supported file type. Use ${ACCEPTED_HINT}.`;
        continue;
      }
      if (file.size > MAX_FILE_SIZE_BYTES) {
        latestError = `"${file.name}" is larger than ${formatFileSize(MAX_FILE_SIZE_BYTES)}.`;
        continue;
      }

      const isImage = file.type.startsWith('image/');
      const previewUrl = isImage ? URL.createObjectURL(file) : '';
      let width = 1240;
      let height = 1754;
      if (isImage) {
        try {
          const dims = await readImageDimensions(previewUrl);
          width = dims.width;
          height = dims.height;
        } catch {
          // Keep the fallback dimensions above if the browser can't decode it.
        }
      }

      accepted.push({
        id: generateId('file'),
        file,
        side: defaultSideForIndex(files.length + accepted.length, documentType),
        previewUrl,
        isImage,
        width,
        height,
      });
    }

    if (accepted.length > 0) {
      setFiles((prev) => [...prev, ...accepted]);
      setErrors((prev) => ({ ...prev, files: undefined }));
    }
    setFileError(latestError);
  }

  function removeFile(id: string) {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((f) => f.id !== id);
    });
  }

  function updateFileSide(id: string, side: DocumentSideLabel) {
    setFiles((prev) => prev.map((f) => (f.id === id ? { ...f, side } : f)));
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    void addFiles(e.dataTransfer.files);
  }

  function onFileInputChange(e: ChangeEvent<HTMLInputElement>) {
    void addFiles(e.target.files);
    e.target.value = '';
  }

  function validate(): boolean {
    const next: FormErrors = {};
    if (!documentType) next.documentType = 'Select the document type being screened.';
    if (!checkpoint) next.checkpoint = 'Select the checkpoint or location.';
    if (subjectInitials && !/^[A-Za-z.\s-]{1,10}$/.test(subjectInitials)) {
      next.subjectInitials = 'Use initials only, e.g. "R.K." — no full names.';
    }
    if (files.length === 0) {
      next.files = 'Attach at least one image of the document before starting the screening.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!validate() || !documentType) return;
    setIsSubmitting(true);
    setSubmitError(null);
    const result = await casesApi.createScreening({
      documentType,
      checkpoint,
      subjectInitials: subjectInitials || 'N.A.',
      files: files.map((f) => ({
        side: f.side,
        name: f.file.name,
        size: f.file.size,
        width: f.width,
        height: f.height,
      })),
    });
    setIsSubmitting(false);
    if (result.status === 'success') {
      navigate(`/review/${result.data.id}`);
    } else {
      setSubmitError(result.error.message);
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-navy">New screening</h1>
          <p className="mt-1 text-sm text-slate-500">Start the review pipeline for a newly captured document.</p>
        </div>
      </div>

      <Card>
        <form onSubmit={onSubmit} noValidate className="space-y-5">
          <div>
            <label htmlFor="documentType" className="mb-1.5 block text-sm font-medium text-navy">
              Document type
            </label>
            <select
              id="documentType"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value as DocumentType)}
              aria-invalid={Boolean(errors.documentType)}
              aria-describedby={errors.documentType ? 'documentType-error' : undefined}
              className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <option value="">Select a document type</option>
              {documentTypes.map((type) => (
                <option key={type} value={type}>
                  {documentTypeLabel(type)}
                </option>
              ))}
            </select>
            {errors.documentType && (
              <p id="documentType-error" className="mt-1.5 text-xs text-danger">
                {errors.documentType}
              </p>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-navy">Document images</span>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
              className={cn(
                'flex flex-col items-center gap-2 rounded-md border-2 border-dashed px-4 py-6 text-center transition-colors',
                isDragging ? 'border-action bg-action-50' : 'border-border bg-navy-50/40',
              )}
            >
              <UploadCloud className="h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="text-sm text-slate-600">
                Drag and drop document pages here, or{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-medium text-action-600 underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action rounded-sm"
                >
                  browse files
                </button>
              </p>
              <p className="text-xs text-slate-400">
                {ACCEPTED_HINT} · up to {formatFileSize(MAX_FILE_SIZE_BYTES)} each · up to {MAX_FILES} pages
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPTED_MIME_TYPES.join(',')}
                onChange={onFileInputChange}
                className="sr-only"
                aria-describedby={errors.files ? 'files-error' : undefined}
              />
            </div>

            {fileError && (
              <p role="alert" className="mt-1.5 text-xs text-danger">
                {fileError}
              </p>
            )}
            {errors.files && (
              <p id="files-error" className="mt-1.5 text-xs text-danger">
                {errors.files}
              </p>
            )}

            {files.length > 0 && (
              <ul className="mt-3 space-y-2">
                {files.map((entry) => (
                  <li key={entry.id} className="flex items-center gap-3 rounded-md border border-border bg-white p-2">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded bg-navy-50">
                      {entry.isImage ? (
                        <img src={entry.previewUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FileText className="h-5 w-5 text-slate-400" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-navy">{entry.file.name}</p>
                      <p className="text-xs text-slate-400">{formatFileSize(entry.file.size)}</p>
                    </div>
                    <label className="sr-only" htmlFor={`side-${entry.id}`}>
                      Page for {entry.file.name}
                    </label>
                    <select
                      id={`side-${entry.id}`}
                      value={entry.side}
                      onChange={(e) => updateFileSide(entry.id, e.target.value as DocumentSideLabel)}
                      className="h-9 rounded-md border border-border bg-white px-2 text-xs text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                    >
                      {(Object.keys(sideLabelText) as DocumentSideLabel[]).map((side) => (
                        <option key={side} value={side}>
                          {sideLabelText[side]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => removeFile(entry.id)}
                      aria-label={`Remove ${entry.file.name}`}
                      className="rounded p-1.5 text-slate-400 hover:bg-danger-50 hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <label htmlFor="checkpoint" className="mb-1.5 block text-sm font-medium text-navy">
              Checkpoint / location
            </label>
            <select
              id="checkpoint"
              value={checkpoint}
              onChange={(e) => setCheckpoint(e.target.value)}
              aria-invalid={Boolean(errors.checkpoint)}
              aria-describedby={errors.checkpoint ? 'checkpoint-error' : undefined}
              className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
            >
              <option value="">Select a checkpoint</option>
              {(checkpoints ?? []).map((cp) => (
                <option key={cp} value={cp}>
                  {cp}
                </option>
              ))}
            </select>
            {errors.checkpoint && (
              <p id="checkpoint-error" className="mt-1.5 text-xs text-danger">
                {errors.checkpoint}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="subjectInitials" className="mb-1.5 block text-sm font-medium text-navy">
              Subject initials <span className="font-normal text-slate-400">(optional, anonymized)</span>
            </label>
            <input
              id="subjectInitials"
              type="text"
              value={subjectInitials}
              onChange={(e) => setSubjectInitials(e.target.value)}
              placeholder="e.g. R.K."
              aria-invalid={Boolean(errors.subjectInitials)}
              aria-describedby="subjectInitials-hint"
              className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm text-navy placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action"
            />
            <p id="subjectInitials-hint" className="mt-1.5 text-xs text-slate-500">
              Use initials only for this prototype. Full identity details are never required to start a screening.
            </p>
            {errors.subjectInitials && <p className="mt-1.5 text-xs text-danger">{errors.subjectInitials}</p>}
          </div>

          {submitError && (
            <p role="alert" className="rounded-md bg-danger-50 px-3 py-2 text-sm text-danger">
              {submitError}
            </p>
          )}

          <Button type="submit" icon={<FilePlus2 className="h-4 w-4" aria-hidden="true" />} disabled={isSubmitting} fullWidth>
            {isSubmitting ? 'Starting screening…' : 'Start screening'}
          </Button>
          <p className="text-center text-xs text-slate-400">
            This creates a local, demo-only case. Uploaded pages stay in this browser tab and are never sent to a real server.
          </p>
        </form>
      </Card>
    </div>
  );
}

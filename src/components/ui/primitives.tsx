import { useId, useState } from 'react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Circle, Info, ShieldCheck } from 'lucide-react';
import { cn } from '../../utils/cn';
import type { CaseStatus, ConfidenceLevel, RiskLevel, Severity } from '../../types';
import { documentTypeLabel as formatDocType, riskLabel, severityLabel, statusLabel } from '../../utils/formatters';
import pramaanLogo from '../../assets/branding/pramaan-logo.png';

// ---------------------------------------------------------------------------
// Brand mark — provided logo artwork (transparent PNG). Sized by height so
// it lines up with adjacent wordmark text regardless of its own aspect ratio.
// ---------------------------------------------------------------------------
export function PramaanMark({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <img
      src={pramaanLogo}
      alt="Pramaan"
      style={{ height: size, width: 'auto' }}
      className={cn('inline-block', className)}
    />
  );
}

/** Styled "Pramaan" brand wordmark (Samarkan display font). Renders as
 * plain text in the DOM, so screen readers read it exactly as "Pramaan" —
 * only the visual rendering changes. Keep this for standalone brand
 * mentions (headers, titles), not for body copy. */
export function Wordmark({ className, as: Component = 'span' }: { className?: string; as?: 'span' | 'h1' | 'div' }) {
  return <Component className={cn('font-brand tracking-wide', className)}>Pramaan</Component>;
}

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------
type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary: 'bg-action text-white hover:bg-action-600 disabled:bg-slate-300',
  secondary: 'bg-white text-navy border border-border hover:bg-navy-50 disabled:text-slate-400',
  ghost: 'bg-transparent text-navy hover:bg-navy-50 disabled:text-slate-400',
  danger: 'bg-danger text-white hover:bg-danger-600 disabled:bg-slate-300',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'text-sm px-3 py-1.5 min-h-[36px]',
  md: 'text-sm px-4 py-2.5 min-h-[44px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  fullWidth,
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors duration-200',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2',
        'disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------
export function Card({
  children,
  className,
  as: Component = 'div',
  padded = true,
}: {
  children: ReactNode;
  className?: string;
  as?: 'div' | 'section' | 'article';
  padded?: boolean;
}) {
  return (
    <Component className={cn('rounded-lg border border-border bg-white', padded && 'p-5', className)}>
      {children}
    </Component>
  );
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------
type Tone = 'navy' | 'action' | 'success' | 'warning' | 'danger' | 'neutral';

const toneClasses: Record<Tone, string> = {
  navy: 'bg-navy-50 text-navy',
  action: 'bg-action-50 text-action-600',
  success: 'bg-success-50 text-success',
  warning: 'bg-warning-50 text-warning',
  danger: 'bg-danger-50 text-danger',
  neutral: 'bg-slate-100 text-slate-600',
};

const toneIcon: Record<Tone, ReactNode> = {
  navy: <Circle className="h-3 w-3" aria-hidden="true" />,
  action: <Circle className="h-3 w-3" aria-hidden="true" />,
  success: <CheckCircle2 className="h-3 w-3" aria-hidden="true" />,
  warning: <AlertCircle className="h-3 w-3" aria-hidden="true" />,
  danger: <AlertTriangle className="h-3 w-3" aria-hidden="true" />,
  neutral: <Circle className="h-3 w-3" aria-hidden="true" />,
};

function Badge({ tone, children }: { tone: Tone; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
        toneClasses[tone],
      )}
    >
      {toneIcon[tone]}
      {children}
    </span>
  );
}

const statusTone: Record<CaseStatus, Tone> = {
  new: 'navy',
  in_analysis: 'action',
  needs_review: 'warning',
  cleared: 'success',
  escalated: 'danger',
  closed: 'neutral',
};

export function StatusBadge({ status }: { status: CaseStatus }) {
  return <Badge tone={statusTone[status]}>{statusLabel(status)}</Badge>;
}

const riskTone: Record<RiskLevel, Tone> = { low: 'success', medium: 'warning', high: 'danger' };

export function RiskBadge({ level }: { level: RiskLevel }) {
  return <Badge tone={riskTone[level]}>{riskLabel(level)}</Badge>;
}

const severityTone: Record<Severity, Tone> = { info: 'neutral', low: 'success', medium: 'warning', high: 'danger' };

export function SeverityBadge({ severity }: { severity: Severity }) {
  return <Badge tone={severityTone[severity]}>{severityLabel(severity)}</Badge>;
}

const confidenceTone: Record<ConfidenceLevel, Tone> = { low: 'neutral', medium: 'action', high: 'navy' };

export function ConfidenceBadge({ level }: { level: ConfidenceLevel }) {
  const labels: Record<ConfidenceLevel, string> = { low: 'Low confidence', medium: 'Medium confidence', high: 'High confidence' };
  return <Badge tone={confidenceTone[level]}>{labels[level]}</Badge>;
}

export function DocumentTypeTag({ type }: { type: Parameters<typeof formatDocType>[0] }) {
  return <Badge tone="neutral">{formatDocType(type)}</Badge>;
}

// ---------------------------------------------------------------------------
// Demo data label — required on every screen that shows mock data.
// ---------------------------------------------------------------------------
export function DemoLabel({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-navy-100 bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy',
        className,
      )}
    >
      <Info className="h-3 w-3" aria-hidden="true" />
      Training / demo data
    </span>
  );
}

// ---------------------------------------------------------------------------
// Tooltip — used for forensic terminology
// ---------------------------------------------------------------------------
export function Tooltip({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span className="relative inline-flex">
      <span
        tabIndex={0}
        aria-describedby={id}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className="cursor-help border-b border-dotted border-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action rounded-sm"
      >
        {children}
      </span>
      {open && (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-md bg-navy px-3 py-2 text-xs leading-relaxed text-white shadow-lg"
        >
          {label}
        </span>
      )}
    </span>
  );
}

// ---------------------------------------------------------------------------
// Stat card — dashboard summary tiles
// ---------------------------------------------------------------------------
export function StatCard({
  label,
  value,
  icon,
  tone = 'navy',
  helpText,
}: {
  label: string;
  value: string;
  icon: ReactNode;
  tone?: Tone;
  helpText?: string;
}) {
  return (
    <Card className="flex items-start justify-between gap-4">
      <div>
        <p className="text-sm text-slate-500">{label}</p>
        <p className="mt-1 text-2xl font-semibold text-navy">{value}</p>
        {helpText && <p className="mt-1 text-xs text-slate-500">{helpText}</p>}
      </div>
      <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center rounded-full', toneClasses[tone])}>
        {icon}
      </span>
    </Card>
  );
}

export function AuthorizedUseNotice({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-start gap-2 text-xs text-slate-500', className)}>
      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      Authorized personnel only. Access is logged and monitored in accordance with departmental policy.
    </p>
  );
}

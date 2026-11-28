import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Fingerprint,
  FileSearch,
  Info,
  LogIn,
  ScanSearch,
  ScrollText,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { PramaanMark, Wordmark } from '../../components/ui/primitives';

const navLinks = [
  { href: '#what-it-does', label: 'What it does' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#accountability', label: 'Accountability' },
];

const features = [
  {
    icon: FileSearch,
    title: 'OCR & document validation',
    body: "Reads a document's fields and checks them against the format its issuing authority uses — expiry, checksums, and security features included.",
  },
  {
    icon: ScanSearch,
    title: 'Pixel-level forensics',
    body: 'Looks for signs of tampering: mismatched compression, inconsistent texture, or edits around the photo region.',
  },
  {
    icon: Fingerprint,
    title: 'Face & cross-identity checks',
    body: 'Compares the document photo against a live capture, and flags other records that may share an identity.',
  },
  {
    icon: ScrollText,
    title: 'Explainable evidence',
    body: "Every flag states what's suspicious, where it is, and why it was raised — never a bare score.",
  },
];

const pipelineSteps = [
  { label: 'Document upload', body: 'The officer captures the front and back of the document at the checkpoint.' },
  { label: 'OCR extraction', body: 'Text fields are read from the document image.' },
  { label: 'Document validation', body: 'Extracted fields are checked against expected formats and checksums.' },
  { label: 'Pixel-level forensics', body: 'The image is examined for tampering signals.' },
  { label: 'Face verification', body: 'The document photo is compared against a live capture.' },
  { label: 'Cross-identity indicators', body: 'The case is checked against other records for shared attributes.' },
  { label: 'Evidence report', body: 'Findings are laid out with what, where, and why for each flag.' },
  { label: 'Officer decision', body: 'A human officer reviews the evidence and records the outcome.' },
];

const accountabilityPoints = [
  'Every closing action needs a written rationale from the officer',
  'Relationship indicators flag a record for review — they never accuse',
  'Every action, automated or manual, is written to an audit trail',
  'Built to be used by keyboard and screen reader alike',
  'No decision is ever made by the system on its own',
];

export function HomePage() {
  return (
    <div className="min-h-screen bg-bg">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-navy focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Identification strip — the honest equivalent of a government "official site" banner */}
      <div className="border-b border-navy-100 bg-navy-50 px-4 py-2 text-center text-xs text-navy sm:px-6">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          This is a design prototype for a government officer tool. It is not a live or official government service.
        </span>
      </div>

      {/* Public header */}
      <header className="sticky top-0 z-20 border-b border-border bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <PramaanMark size={30} />
            <Wordmark className="text-xl text-navy" />
          </div>
          <nav aria-label="Primary" className="ml-6 hidden gap-6 md:flex">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="text-sm font-medium text-slate-600 hover:text-navy">
                {link.label}
              </a>
            ))}
          </nav>
          <Link
            to="/login"
            className="ml-auto inline-flex min-h-[40px] items-center gap-2 rounded-md bg-action px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-action-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Officer login
          </Link>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="focus:outline-none">
        {/* Hero */}
        <section className="bg-navy">
          <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-5 lg:py-24">
            <div className="lg:col-span-3">
              <Wordmark as="h1" className="text-5xl text-white sm:text-6xl" />
              <p className="mt-3 text-xl font-medium text-white/90">Evidence for every decision.</p>
              <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/70 sm:text-base">
                Pramaan lays out document extraction, validation, forensic signals, and face comparison as evidence an
                officer can weigh — not a verdict. The final call always stays with a human reviewer.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to="/login"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md bg-white px-5 py-2.5 text-sm font-medium text-navy transition-colors duration-200 hover:bg-navy-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  Officer login
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-white/30 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
                >
                  See how it works
                </a>
              </div>
              <dl className="mt-10 grid max-w-lg grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
                <div>
                  <dt className="sr-only">Decision authority</dt>
                  <dd className="flex items-start gap-2 text-xs leading-snug text-white/70">
                    <Users className="mt-0.5 h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
                    Human decision on every case
                  </dd>
                </div>
                <div>
                  <dt className="sr-only">Accessibility target</dt>
                  <dd className="flex items-start gap-2 text-xs leading-snug text-white/70">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
                    Built to WCAG 2.2 AA
                  </dd>
                </div>
                <div>
                  <dt className="sr-only">Audit logging</dt>
                  <dd className="flex items-start gap-2 text-xs leading-snug text-white/70">
                    <ScrollText className="mt-0.5 h-4 w-4 shrink-0 text-white/50" aria-hidden="true" />
                    Every action is logged
                  </dd>
                </div>
              </dl>
            </div>

            <div className="hidden justify-center lg:col-span-2 lg:flex" aria-hidden="true">
              <PramaanMark size={280} />
            </div>
          </div>
        </section>

        {/* What it does */}
        <section id="what-it-does" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-semibold text-navy">What Pramaan does</h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Four checks, laid out as evidence an officer can weigh — not a score to trust blindly.
          </p>
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="rounded-lg border border-border bg-white p-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-navy-50 text-navy">
                  <feature.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-sm font-semibold text-navy">{feature.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="border-y border-border bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-semibold text-navy">How a screening moves through Pramaan</h2>
            <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
              Eight stages, in order, from capture to a recorded officer decision.
            </p>
            <ol className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {pipelineSteps.map((step, index) => (
                <li key={step.label} className="rounded-lg border border-border p-4">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-action-50 text-xs font-semibold text-action-600">
                    {index + 1}
                  </span>
                  <p className="mt-3 text-sm font-medium text-navy">{step.label}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Accountability */}
        <section id="accountability" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
            <div className="border-l-2 border-action pl-6">
              <p className="text-2xl font-semibold leading-snug text-navy sm:text-3xl">
                Pramaan surfaces evidence. The officer decides.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                No screen in Pramaan implies that a risk score is a finding of fact. Wording stays in the range of
                "needs officer review" — never "confirmed" or "fraudulent."
              </p>
            </div>
            <ul className="space-y-3">
              {accountabilityPoints.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Standards strip */}
        <section className="border-y border-border bg-navy-50">
          <div className="mx-auto max-w-6xl px-4 py-6 text-center text-xs text-navy sm:px-6">
            Designed against India's GIGW 3.0 guidance, WCAG 2.2 AA, and public-sector design principles for
            accessibility, trust, and continuity.
          </div>
        </section>

        {/* Closing CTA */}
        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-xl font-semibold text-navy">Authorized officer?</h2>
          <p className="mt-2 text-sm text-slate-600">Sign in to continue to your case queue.</p>
          <Link
            to="/login"
            className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-md bg-action px-5 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-action-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Officer login
          </Link>
        </section>
      </main>

      <footer className="border-t border-border bg-white">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-8 px-4 py-10 sm:px-6 md:grid-cols-4">
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center gap-2">
              <PramaanMark size={24} />
              <Wordmark className="text-lg text-navy" />
            </div>
            <p className="mt-2 text-xs text-slate-500">Evidence for every decision.</p>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-normal text-slate-400">Pramaan</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href="#what-it-does" className="text-slate-600 hover:text-navy">What it does</a></li>
              <li><a href="#how-it-works" className="text-slate-600 hover:text-navy">How it works</a></li>
              <li><a href="#accountability" className="text-slate-600 hover:text-navy">Accountability</a></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-normal text-slate-400">Resources</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li><a href="#accessibility" className="text-slate-600 hover:text-navy">Accessibility statement</a></li>
              <li><a href="#privacy" className="text-slate-600 hover:text-navy">Privacy &amp; data handling</a></li>
              <li><a href="#help" className="text-slate-600 hover:text-navy">Help &amp; support</a></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-normal text-slate-400">Access</p>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/login" className="text-slate-600 hover:text-navy">
                  Officer login
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border px-4 py-4 sm:px-6">
          <p className="mx-auto max-w-6xl text-xs text-slate-400">
            Prototype build. Not a live government service. Authorized personnel only beyond this page — access to
            the officer console is logged and monitored.
          </p>
        </div>
      </footer>
    </div>
  );
}

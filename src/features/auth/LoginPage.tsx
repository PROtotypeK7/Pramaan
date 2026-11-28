import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { HelpCircle, Info, ShieldCheck } from 'lucide-react';
import { PramaanMark, Wordmark } from '../../components/ui/primitives';
import { useAuth } from '../../state/appState';

export function LoginPage() {
  const { signIn, isSigningIn, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  async function handleSignIn() {
    const ok = await signIn();
    if (ok) navigate('/dashboard', { replace: true });
  }

  if (isAuthenticated) return null;

  return (
    <div className="flex min-h-screen flex-col bg-bg">
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm">
          <div className="flex flex-col items-center text-center">
            <PramaanMark size={64} />
            <Wordmark as="h1" className="mt-4 text-4xl text-navy" />
            <p className="mt-1 text-sm font-medium text-action-600">Evidence for every decision.</p>
            <p className="mt-4 text-sm leading-relaxed text-slate-600">
              AI-assisted identity and document verification for authorized officers. Pramaan surfaces evidence for
              review — every final decision stays with a human officer.
            </p>
          </div>

          <div className="mt-8 rounded-lg border border-border bg-white p-6 shadow-sm">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={isSigningIn}
              className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-md bg-action px-4 py-2.5 text-sm font-medium text-white transition-colors duration-200 hover:bg-action-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-action focus-visible:ring-offset-2 disabled:bg-slate-300"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              {isSigningIn ? 'Signing in…' : 'Continue with secure sign-in'}
            </button>
            <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-500">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              This is a frontend prototype. Sign-in is simulated and does not contact a real identity provider.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4 text-xs text-slate-500">
            <a href="#accessibility" className="inline-flex items-center gap-1 underline-offset-2 hover:text-navy hover:underline">
              <Info className="h-3.5 w-3.5" aria-hidden="true" />
              Accessibility statement
            </a>
            <a href="#help" className="inline-flex items-center gap-1 underline-offset-2 hover:text-navy hover:underline">
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              Help &amp; support
            </a>
          </div>

          <p className="mt-6 text-center text-xs leading-relaxed text-slate-400">
            Authorized personnel only. Unauthorized access, or any attempt to circumvent access controls, is
            prohibited and may be subject to disciplinary or legal action. Access to this system is logged.
          </p>
        </div>
      </main>
    </div>
  );
}

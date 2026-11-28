import { useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { landingCopy } from './landingCopy';

/**
 * Provider-neutral sign-in CTA used in the hero and closing section.
 *
 * Clicks call useAuth().login() (Auth0 loginWithRedirect — no reload, no
 * /login link, per spec Non-Goal). While the redirect is in flight the button
 * disables and shows a spinner; a failed redirect surfaces an inline es-AR
 * error with the landing intact (SC-LAND-4). `variant` picks colors for dark
 * (hero gradient) vs light (module sections) backgrounds.
 */
export function LandingCTAButton({ variant = 'light' }: { variant?: 'dark' | 'light' }) {
  const { login, isLoading } = useAuth();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const busy = isLoading || pending;

  const handleClick = async () => {
    if (busy) return;
    setFailed(false);
    setPending(true);
    try {
      await login();
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  };

  const buttonColors =
    variant === 'dark'
      ? 'bg-chalk text-moss-900 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber focus-visible:ring-offset-2 focus-visible:ring-offset-moss-900'
      : 'bg-moss-600 text-chalk hover:bg-moss-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-moss-600 focus-visible:ring-offset-2 focus-visible:ring-offset-white';

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className={`inline-flex items-center justify-center gap-3 min-h-[44px] rounded-lg px-6 py-3 font-semibold shadow-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${buttonColors}`}
      >
        {landingCopy.hero.cta}
        <ArrowUpRight className="h-5 w-5" aria-hidden="true" />
        {busy && (
          <span
            aria-hidden="true"
            className={`w-4 h-4 border-2 border-t-transparent rounded-full animate-spin motion-reduce:animate-none ${
              variant === 'dark' ? 'border-moss-800' : 'border-chalk'
            }`}
          />
        )}
      </button>
      {failed && (
        <p
          role="alert"
          className={`mt-3 text-sm ${variant === 'dark' ? 'text-red-200' : 'text-red-600'}`}
        >
          {landingCopy.hero.error}
        </p>
      )}
    </div>
  );
}

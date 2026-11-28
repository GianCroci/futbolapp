import { Goal } from 'lucide-react';
import { landingCopy } from './landingCopy';

/**
 * Minimal landing footer: Goal logo, brand and copyright on the moss-950
 * night-half strip. Intentionally NO sign-in link (SC-LAND-10) — the only
 * login path on the landing is the sign-in CTA buttons.
 */
export function LandingFooter() {
  return (
    <footer className="bg-moss-950 text-chalk/80 border-t border-chalk/10">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-full bg-amber text-moss-950 flex items-center justify-center">
            <Goal className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-display text-white">{landingCopy.brand}</span>
        </div>
        <p className="text-sm text-sage">
          {landingCopy.footer.copyright(new Date().getFullYear())}
        </p>
      </div>
    </footer>
  );
}

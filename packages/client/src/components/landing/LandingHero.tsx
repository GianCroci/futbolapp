import { ArrowDown, Goal } from 'lucide-react';
import { LandingCTAButton } from './LandingCTAButton';
import { WorkspacePreview } from './WorkspacePreview';
import { landingCopy } from './landingCopy';

export function LandingHero() {
  return (
    <header className="bg-moss-900 text-chalk">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <nav aria-label={landingCopy.navigation.label} className="flex min-h-20 items-center justify-between gap-4 border-b border-chalk/15">
          <a href="#" className="flex items-center gap-2 font-display text-lg focus-visible:outline-2 focus-visible:outline-amber">
            <Goal className="h-7 w-7 text-amber" aria-hidden="true" />
            {landingCopy.brand}
          </a>
          <a href="#primeros-pasos" className="py-3 text-sm text-chalk underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-amber">
            {landingCopy.navigation.start}
          </a>
        </nav>
        <div className="grid items-center gap-12 py-14 lg:grid-cols-[1fr_1.05fr] lg:gap-14">
          <div>
            <p className="mb-5 text-xs font-semibold uppercase tracking-[0.18em] text-sage">{landingCopy.hero.kicker}</p>
            <h1 className="max-w-xl font-display text-[2.75rem] leading-[1.06] tracking-tight sm:text-6xl">
              {landingCopy.hero.title} <span className="text-amber">{landingCopy.hero.emphasis}</span>
            </h1>
            <p className="mt-6 max-w-lg text-base leading-relaxed text-chalk/80 sm:text-lg">{landingCopy.hero.subtitle}</p>
            <div className="mt-8"><LandingCTAButton variant="dark" /></div>
            <p className="mt-3 text-sm text-sage">{landingCopy.hero.note}</p>
            <a href="#equipo-y-formaciones" className="mt-8 inline-flex min-h-11 items-center gap-2 text-sm text-chalk underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-amber">
              {landingCopy.hero.explore}<ArrowDown className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
          <WorkspacePreview />
        </div>
      </div>
    </header>
  );
}

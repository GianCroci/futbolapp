import { LandingCTAButton } from './LandingCTAButton';
import { landingCopy } from './landingCopy';

export function GettingStarted() {
  const copy = landingCopy.start;
  return (
    <section id="primeros-pasos" aria-labelledby="getting-started-title" className="border-b border-moss-900/15 bg-paper text-moss-900">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-20">
          <h2 id="getting-started-title" className="font-display text-3xl leading-tight tracking-tight">{copy.title}</h2>
          <p className="leading-relaxed text-moss-700">{copy.desc}</p>
        </div>
        <ol className="mt-9 grid gap-7 md:grid-cols-3 md:gap-8">
          {copy.steps.map((step, index) => (
            <li key={step.title} className="border-t border-moss-900/20 pt-4">
              <span className="font-mono text-sm text-moss-600" aria-hidden="true">0{index + 1}</span>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-moss-700">{step.desc}</p>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-sm leading-relaxed text-moss-700">{copy.training}</p>
      </div>
    </section>
  );
}

export function LandingClosing() {
  return (
    <section aria-labelledby="closing-title" className="bg-moss-900 text-chalk">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-8 px-5 py-14 sm:px-8 sm:py-16 lg:flex-row lg:items-center">
        <div><p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-sage">{landingCopy.closing.kicker}</p><h2 id="closing-title" className="font-display text-3xl tracking-tight sm:text-4xl">{landingCopy.closing.title}</h2><p className="mt-4 max-w-xl leading-relaxed text-chalk/80">{landingCopy.closing.desc}</p></div>
        <div className="shrink-0"><LandingCTAButton variant="dark" /></div>
      </div>
    </section>
  );
}

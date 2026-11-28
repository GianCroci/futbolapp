import { FeatureCard } from './FeatureCard';
import { landingCopy, type LandingModule } from './landingCopy';

interface ModuleSectionProps {
  module: LandingModule;
  reversed?: boolean;
}

export function ModuleSection({ module, reversed = false }: ModuleSectionProps) {
  const Preview = module.preview;
  return (
    <section id={module.id} aria-labelledby={`${module.id}-title`} className={reversed ? 'bg-[var(--club-grass)]' : 'bg-[var(--club-surface)]'}>
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 sm:py-20 lg:grid-cols-2 lg:items-center lg:gap-20">
        <div className={reversed ? 'lg:order-2' : undefined}>
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-moss-600">{module.eyebrow}</p>
          <h2 id={`${module.id}-title`} className="font-display text-3xl leading-tight tracking-tight text-moss-900 sm:text-4xl">{module.title}</h2>
          <p className="mt-4 text-base leading-relaxed text-moss-700">{module.desc}</p>
          <div className="mt-6 divide-y divide-moss-900/15">
            {module.features.map((feature) => <FeatureCard key={feature.title} {...feature} />)}
          </div>
        </div>
        <figure className={`min-w-0 ${reversed ? 'lg:order-1' : ''}`}>
          <div className="rounded-2xl bg-moss-900 p-5 shadow-lg sm:p-8">
            <div className="mb-6 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sage"><module.icon className="h-4 w-4" aria-hidden="true" />{module.previewTitle}</div>
            <Preview />
            <p className="mt-6 border-t border-chalk/20 pt-4 text-sm leading-relaxed text-chalk">{module.previewNote}</p>
          </div>
          <figcaption className="mt-3 text-xs leading-relaxed text-moss-700">{landingCopy.workspace.example}</figcaption>
        </figure>
      </div>
    </section>
  );
}

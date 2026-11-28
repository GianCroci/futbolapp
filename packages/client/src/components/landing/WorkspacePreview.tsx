import { ClipboardList, Users } from 'lucide-react';
import { FormationPreview } from './previews/FormationPreview';
import { landingCopy } from './landingCopy';

/** Illustrative team sheet, deliberately labeled rather than presented as live UI. */
export function WorkspacePreview() {
  const copy = landingCopy.workspace;
  return (
    <figure className="min-w-0 rounded-2xl border border-chalk/25 bg-chalk p-3 text-moss-900 shadow-2xl sm:p-5">
      <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-moss-900/15 pb-3 text-xs">
        <span className="font-semibold uppercase tracking-widest">{copy.label}</span>
        <span>{copy.example}</span>
      </figcaption>
      <div className="flex items-center gap-3 py-5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-moss-900 font-display text-sm text-chalk" aria-hidden="true">CB</div>
        <div><p className="font-display text-xl">{copy.team}</p><p className="mt-1 text-xs text-moss-700">{copy.category}</p></div>
      </div>
      <div className="rounded-xl bg-moss-800 p-3 text-chalk sm:p-4">
        <div className="mb-3 flex items-center justify-between gap-3 text-sm"><span>{copy.formation}</span><span className="rounded bg-chalk/10 px-2 py-1 font-mono text-amber">4–4–2</span></div>
        <FormationPreview />
        <p className="mt-3 text-xs leading-relaxed text-chalk/80">{copy.formationNote}</p>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className="rounded-lg border border-moss-900/15 p-3"><Users className="mb-2 h-4 w-4 text-moss-600" aria-hidden="true" /><p className="text-sm font-semibold">{copy.roster}</p><p className="mt-1 text-xs leading-relaxed text-moss-700">{copy.rosterNote}</p></div>
        <div className="rounded-lg border border-moss-900/15 p-3"><ClipboardList className="mb-2 h-4 w-4 text-moss-600" aria-hidden="true" /><p className="text-sm font-semibold">{copy.match}</p><p className="mt-1 text-xs leading-relaxed text-moss-700">{copy.matchNote}</p></div>
      </div>
      <p className="px-1 pt-3 text-xs leading-relaxed text-moss-700">{copy.disclaimer}</p>
    </figure>
  );
}

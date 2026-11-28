import { ACCOUNT_PLANS, type AccountPlanUsage } from '@futbolapp/contracts';

export function AccountPlanCard({ usage }: { usage: AccountPlanUsage }) {
  const { plan, teamsUsed, teamLimit } = usage;
  return (
    <section aria-label="Plan de tu cuenta" className="panel mb-5 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-4">
        <div className="min-w-0">
          <p className="eyebrow">CUPO DE PLANTELES</p>
          <h2 className="mt-1 text-lg font-bold">Plan {ACCOUNT_PLANS[plan].name}</h2>
          <p className="mt-1 text-sm text-slate-600">
            {teamsUsed} de {teamLimit} planteles propios
          </p>
          {teamsUsed >= teamLimit && (
            <p className="mt-2 text-sm text-slate-600">
              {teamsUsed > teamLimit
                ? 'Podés seguir usando tus planteles actuales. Para crear otro necesitás cupo disponible.'
                : 'Llegaste al límite de tu plan.'}
            </p>
          )}
        </div>
        <ul className="flex flex-wrap gap-2" aria-label="Planes disponibles">
          {Object.entries(ACCOUNT_PLANS).map(([key, option]) => (
            <li
              key={key}
              className={`rounded-lg border px-3 py-2 text-xs ${key === plan ? 'border-emerald-700 bg-emerald-50 text-emerald-900' : 'border-slate-200 text-slate-600'}`}
            >
              <strong className="block">
                {option.name}
                {key === plan && ' · Actual'}
              </strong>
              <span>
                Hasta {option.teamLimit} {option.teamLimit === 1 ? 'plantel' : 'planteles'}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

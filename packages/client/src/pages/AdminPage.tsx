import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isAxiosError } from 'axios';
import { ACCOUNT_PLANS, type AccountPlan } from '@futbolapp/contracts';
import { AppLayout } from '../components/layout/AppLayout';
import { Modal } from '../components/common/Modal';
import api, { errorMessage } from '../services/api';

interface Account {
  id: string;
  email: string;
  name: string | null;
  plan: AccountPlan;
  lastSeenAt: string | null;
  _count: { teams: number };
}

interface AccountsPage {
  users: Account[];
  total: number;
  active: number;
  hasNext: boolean;
}
const date = new Intl.DateTimeFormat('es-AR', { dateStyle: 'medium', timeStyle: 'short' });

export default function AdminPage() {
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [activeOnly, setActiveOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState<AccountsPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [denied, setDenied] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [edit, setEdit] = useState<Account | null>(null);
  const [plan, setPlan] = useState<AccountPlan>('FREE');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api
      .get<AccountsPage>('/admin/users', {
        params: { q: query, active: activeOnly, page },
        signal: controller.signal,
      })
      .then(({ data }) => {
        setResult(data);
        setDenied(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setResult(null);
        setDenied(isAxiosError(err) && err.response?.status === 403);
        setError(errorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, activeOnly, page, version]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!edit || edit.plan === plan || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      await api.put(`/admin/users/${edit.id}/plan`, { plan, expectedPlan: edit.plan });
      setNotice(`Plan ${ACCOUNT_PLANS[plan].name} asignado a ${edit.name || edit.email}.`);
      setEdit(null);
      setVersion((value) => value + 1);
    } catch (err) {
      const status = isAxiosError(err) ? err.response?.status : undefined;
      if (status === 403 || status === 409 || status === 404) {
        setEdit(null);
        setNotice('');
        if (status === 403) {
          setResult(null);
          setDenied(true);
        } else setVersion((value) => value + 1);
        setSaveError(errorMessage(err));
      } else setSaveError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <p className="eyebrow">GESTIÓN DE FUTBOLAPP</p>
          <h1>Administración</h1>
          <p>Consultá la actividad de las cuentas y administrá sus planes.</p>
        </div>
      </div>
      {denied ? (
        <section className="panel p-5">
          <h2 className="font-bold">Acceso restringido</h2>
          <p className="mt-2 text-sm text-slate-600">
            Tu cuenta no tiene permisos de administración.
          </p>
          <Link className="text-link mt-4" to="/dashboard">
            Volver a la mesa de trabajo
          </Link>
        </section>
      ) : (
        <>
          {result && (
            <section className="grid grid-cols-2 gap-3 mb-5" aria-label="Resumen de cuentas">
              <div className="panel p-4">
                <p className="eyebrow">CUENTAS REGISTRADAS</p>
                <strong className="block mt-1 text-2xl tabular-nums">{result.total}</strong>
              </div>
              <div className="panel p-4">
                <p className="eyebrow">ACTIVAS EN 30 DÍAS</p>
                <strong className="block mt-1 text-2xl tabular-nums">{result.active}</strong>
              </div>
            </section>
          )}
          <section className="panel p-4 sm:p-5" aria-label="Usuarios">
            <form
              className="flex flex-wrap gap-3 items-end mb-4"
              onSubmit={(event) => {
                event.preventDefault();
                setPage(1);
                setQuery(input.trim());
              }}
            >
              <label className="flex-1 min-w-[12rem]">
                <span className="field-label">Nombre o correo</span>
                <input
                  className="workspace-input"
                  type="search"
                  maxLength={200}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                />
              </label>
              <button className="button-secondary">Buscar</button>
              <label className="flex min-h-10 items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={activeOnly}
                  onChange={(event) => {
                    setPage(1);
                    setActiveOnly(event.target.checked);
                  }}
                />{' '}
                Solo activas en 30 días
              </label>
            </form>
            {notice && (
              <p className="notice-success mb-3" role="status">
                {notice}
              </p>
            )}
            {!edit && saveError && (
              <p className="notice-error mb-3" role="alert">
                {saveError}
              </p>
            )}
            {error && (
              <p className="notice-error mb-3" role="alert">
                {error}{' '}
                <button
                  type="button"
                  className="text-link"
                  onClick={() => setVersion((value) => value + 1)}
                >
                  Reintentar
                </button>
              </p>
            )}
            {loading ? (
              <p role="status" className="text-sm text-slate-600">
                Cargando cuentas…
              </p>
            ) : (
              result && (
                <>
                  {result.users.length === 0 ? (
                    <p className="text-sm text-slate-600">
                      No hay cuentas que coincidan con la búsqueda.
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {result.users.map((account) => (
                        <li
                          key={account.id}
                          className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)_auto] sm:items-center"
                        >
                          <div className="min-w-0">
                            <p className="break-words font-semibold">
                              {account.name || 'Sin nombre'}
                            </p>
                            <p className="break-words text-sm text-slate-600">{account.email}</p>
                          </div>
                          <div className="text-sm">
                            <p className="font-semibold">
                              {ACCOUNT_PLANS[account.plan].name} · {account._count.teams} de{' '}
                              {ACCOUNT_PLANS[account.plan].teamLimit} planteles
                            </p>
                            <p className="text-slate-600">
                              {account.lastSeenAt
                                ? `Actividad: ${date.format(new Date(account.lastSeenAt))}`
                                : 'Sin actividad registrada'}
                            </p>
                          </div>
                          <button
                            type="button"
                            className="button-secondary justify-self-start"
                            aria-label={`Cambiar plan de ${account.email}`}
                            onClick={() => {
                              setEdit(account);
                              setPlan(account.plan);
                              setSaveError('');
                              setNotice('');
                            }}
                          >
                            Cambiar plan
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {(page > 1 || result.hasNext) && (
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        className="button-secondary"
                        disabled={page === 1}
                        onClick={() => setPage(page - 1)}
                      >
                        Anterior
                      </button>
                      <span className="text-sm">Página {page}</span>
                      <button
                        type="button"
                        className="button-secondary"
                        disabled={!result.hasNext}
                        onClick={() => setPage(page + 1)}
                      >
                        Siguiente
                      </button>
                    </div>
                  )}
                </>
              )
            )}
          </section>
        </>
      )}
      {edit && (
        <Modal
          isOpen
          onClose={() => {
            if (!saving) setEdit(null);
          }}
          title="Cambiar plan"
        >
          <form className="space-y-4" onSubmit={save}>
            <p className="break-words text-sm text-slate-600">Cuenta: {edit.email}</p>
            <label className="block">
              <span className="field-label">Nuevo plan</span>
              <select
                aria-label="Nuevo plan"
                className="workspace-input"
                value={plan}
                disabled={saving}
                onChange={(event) => setPlan(event.target.value as AccountPlan)}
              >
                {Object.entries(ACCOUNT_PLANS).map(([key, option]) => (
                  <option key={key} value={key}>
                    {option.name} · Hasta {option.teamLimit}
                  </option>
                ))}
              </select>
            </label>
            {edit._count.teams > ACCOUNT_PLANS[plan].teamLimit && (
              <p className="text-sm text-slate-600">
                La cuenta conserva sus planteles actuales. No podrá crear otro hasta tener cupo.
              </p>
            )}
            {saveError && (
              <p className="notice-error" role="alert">
                {saveError}
              </p>
            )}
            <button className="button-primary" disabled={saving || edit.plan === plan}>
              {saving ? 'Guardando…' : 'Guardar plan'}
            </button>
          </form>
        </Modal>
      )}
    </AppLayout>
  );
}

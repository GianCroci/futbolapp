import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Copy, Trash2, ArrowUpRight, Search, Dumbbell, Clock } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { Modal } from '../components/common/Modal';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { useTrainingStore } from '../store/trainingStore';
import { Team, TrainingWeek } from '../types';
import { WorkWeeks } from '../components/training/WorkWeeks';
import api, { errorMessage } from '../services/api';
import { calendarDate, today } from '../utils/dates';
export function TrainingSessionsPage() {
  const {
    sessions,
    nextCursor,
    isLoading,
    error: loadError,
    fetchSessions,
    createSession,
    deleteSession,
    updateSession,
  } = useTrainingStore();
  const [teams, setTeams] = useState<Team[]>([]);
  const [weeks, setWeeks] = useState<TrainingWeek[]>([]);
  const [params, setParams] = useSearchParams();
  const selectedWeekId = params.get('semana') || '';
  const selectedWeek = weeks.find((w) => w.id === selectedWeekId);
  const refreshWeeks = useCallback(async () => {
    const { data } = await api.get<TrainingWeek[]>('/training-sessions/weeks');
    setWeeks(data);
  }, []);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('ALL');
  const [form, setForm] = useState({
    name: '',
    date: today(),
    teamId: '',
    objective: '',
    location: '',
    weekId: '',
  });
  const navigate = useNavigate();
  useEffect(() => {
    void fetchSessions(false, selectedWeekId);
  }, [fetchSessions, selectedWeekId]);
  useEffect(() => {
    void refreshWeeks().catch((e) => setError(errorMessage(e)));
    api
      .get<Team[]>('/teams')
      .then((r) => setTeams(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [refreshWeeks]);
  const beginSession = () => {
    let date = today();
    if (selectedWeek) {
      const start = new Date(selectedWeek.startDate);
      const used = new Set(sessions.map((s) => s.date.slice(0, 10)));
      for (let day = 0; day < 7; day++) {
        const next = new Date(start);
        next.setUTCDate(start.getUTCDate() + day);
        date = next.toISOString().slice(0, 10);
        if (!used.has(date)) break;
      }
    }
    setForm({
      name: '',
      date,
      teamId: selectedWeek?.teamId || '',
      objective: '',
      location: '',
      weekId: selectedWeek?.id || '',
    });
    setOpen(true);
    setError('');
  };
  const filtered = sessions.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) &&
      (filter === 'ALL' ||
        (filter === 'UPCOMING' ? s.date.slice(0, 10) >= today() : s.date.slice(0, 10) < today())),
  );
  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const session = await createSession({
        ...form,
        teamId: form.teamId || null,
        weekId: form.weekId || null,
      });
      setOpen(false);
      navigate(`/entrenamientos/${session.id}`);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <p className="eyebrow">DEL OBJETIVO AL EJERCICIO</p>
          <h1>Prepará la práctica.</h1>
          <p>Una sesión clara, un equipo que sabe qué trabajar.</p>
        </div>
        <button
          className="button-primary"
          onClick={beginSession}
          disabled={selectedWeek?.accessRole === 'VIEWER'}
        >
          <Plus size={17} />
          Planificar entrenamiento
        </button>
      </div>
      <WorkWeeks
        weeks={weeks}
        teams={teams}
        selected={selectedWeekId}
        onSelect={(id) => setParams(id ? { semana: id } : {})}
        onRefresh={refreshWeeks}
      />
      <div className="panel p-5 mb-6 flex items-center gap-5">
        <div className="matchday-icon !mb-0">
          <Dumbbell size={25} />
        </div>
        <div>
          <strong className="text-sm">
            {selectedWeek?.name ||
              (selectedWeekId === 'none' ? 'Sesiones sin semana' : 'Tu planificación')}
          </strong>
          <p className="text-xs text-slate-500 mt-1">
            {sessions.filter((s) => s.date.slice(0, 10) >= today()).length} sesiones por delante ·{' '}
            {sessions.length} planificaciones cargadas
          </p>
        </div>
        <Link to="/ejercicios" className="text-link ml-auto">
          Biblioteca
          <ArrowUpRight size={16} />
        </Link>
      </div>
      {(loadError || error) && (
        <div className="notice-error" role="alert">
          {loadError || error}
        </div>
      )}
      <div className="flex flex-wrap gap-3 justify-between items-center mb-5">
        <div className="flex items-center bg-[var(--club-surface)] border border-[var(--club-line)] rounded-lg px-3 py-2 gap-2">
          <Search size={16} className="text-slate-400" />
          <input
            className="outline-none text-xs bg-transparent"
            aria-label="Buscar entrenamientos"
            placeholder="Buscar una sesión"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <select
          className="workspace-input !w-auto"
          aria-label="Período"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="ALL">Todas las sesiones</option>
          <option value="UPCOMING">Próximas</option>
          <option value="PAST">Anteriores</option>
        </select>
      </div>
      {isLoading ? (
        <div className="workspace-empty">Cargando entrenamientos…</div>
      ) : filtered.length ? (
        <div className="grid gap-3">
          {filtered.map((session) => (
            <article className="training-card" key={session.id}>
              <div className="date-tile">
                <strong>{calendarDate(session.date, { day: '2-digit' })}</strong>
                <span>{calendarDate(session.date, { month: 'short' })}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="eyebrow">
                  {teams.find((t) => t.id === session.teamId)?.name || 'Planificación personal'}
                </p>
                <Link
                  to={`/entrenamientos/${session.id}`}
                  className="block font-bold text-base mt-1"
                >
                  {session.name}
                </Link>
                <p className="text-xs text-slate-500 mt-1">
                  {session.objective || 'Agregá un objetivo para orientar la práctica.'}
                </p>
                <label className="block mt-2 max-w-xs">
                  <span className="sr-only">Semana de {session.name}</span>
                  <select
                    aria-label={`Semana de ${session.name}`}
                    className="workspace-input !text-xs"
                    value={session.weekId || ''}
                    disabled={busy || session.accessRole === 'VIEWER'}
                    onChange={async (e) => {
                      setBusy(true);
                      try {
                        const saved = await updateSession(session.id, {
                          weekId: e.target.value || null,
                        });
                        if (saved) {
                          await refreshWeeks();
                          await fetchSessions(false, selectedWeekId);
                        }
                      } catch (e) {
                        setError(errorMessage(e));
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <option value="">Sin semana</option>
                    {weeks
                      .filter((w) => (w.teamId || null) === (session.teamId || null))
                      .map((w) => (
                        <option key={w.id} value={w.id} disabled={w.accessRole === 'VIEWER'}>
                          {w.name}
                        </option>
                      ))}
                  </select>
                </label>
                <div className="training-timeline">
                  {session.stages?.map((s, i) => (
                    <span key={s.id || i} style={{ flex: s.duration || 15 }}>
                      {s.name}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-xs text-slate-500 inline-flex gap-1 items-center mr-2">
                  <Clock size={13} />
                  {session.stages?.reduce((a, s) => a + (s.duration || 15), 0) || 0} min
                </span>
                <button
                  className="icon-button"
                  title="Duplicar sesión"
                  aria-label={`Duplicar ${session.name}`}
                  disabled={busy || session.accessRole === 'VIEWER'}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const { data } = await api.post(
                        `/workspace/training/${session.id}/duplicate`,
                        { date: today() },
                      );
                      navigate(`/entrenamientos/${data.id}`);
                    } catch (e) {
                      setError(errorMessage(e));
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  <Copy size={16} />
                </button>
                <button
                  className="icon-button"
                  aria-label={`Eliminar ${session.name}`}
                  disabled={session.accessRole === 'VIEWER'}
                  onClick={() => setDeleting(session.id)}
                >
                  <Trash2 size={16} />
                </button>
                <Link
                  to={`/entrenamientos/${session.id}`}
                  className="icon-button"
                  aria-label={`Abrir ${session.name}`}
                >
                  <ArrowUpRight size={19} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="workspace-empty">
          <Dumbbell size={40} />
          <h3>La cancha está lista para tu idea.</h3>
          <p>
            Planificá una sesión con etapas, tiempos y ejercicios. Podés asociarla a un equipo o
            trabajar de forma independiente.
          </p>
          <button
            className="button-primary"
            onClick={beginSession}
            disabled={selectedWeek?.accessRole === 'VIEWER'}
          >
            Crear primera sesión
          </button>
        </div>
      )}
      {nextCursor && (
        <button
          className="button-secondary my-5"
          disabled={isLoading}
          onClick={() => void fetchSessions(true)}
        >
          Cargar más entrenamientos
        </button>
      )}
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Planificar entrenamiento">
        <form onSubmit={create} className="space-y-4">
          <label className="block">
            <span className="field-label">Nombre</span>
            <input
              required
              maxLength={200}
              className="workspace-input"
              placeholder="Ej.: Salida bajo presión"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label>
              <span className="field-label">Fecha</span>
              <input
                required
                className="workspace-input"
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </label>
            <label>
              <span className="field-label">Equipo</span>
              <select
                className="workspace-input"
                value={form.teamId}
                onChange={(e) => setForm({ ...form, teamId: e.target.value, weekId: '' })}
              >
                <option value="">Independiente</option>
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="field-label">Semana de trabajo</span>
            <select
              aria-label="Semana de trabajo"
              className="workspace-input"
              value={form.weekId}
              onChange={(e) => setForm({ ...form, weekId: e.target.value })}
            >
              <option value="">Sin semana</option>
              {weeks
                .filter((w) => (w.teamId || '') === form.teamId && w.accessRole !== 'VIEWER')
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Objetivo de la sesión</span>
            <textarea
              className="workspace-input"
              maxLength={1000}
              rows={3}
              placeholder="¿Qué querés que el equipo se lleve de esta práctica?"
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">Lugar</span>
            <input
              className="workspace-input"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
            />
          </label>
          {error && (
            <p role="alert" className="notice-error">
              {error}
            </p>
          )}
          <button className="button-primary w-full" disabled={busy}>
            {busy ? 'Creando…' : 'Crear planificación'}
          </button>
        </form>
      </Modal>
      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        title="Eliminar entrenamiento"
        message="Se eliminarán la sesión, sus diagramas y etapas. Esta acción no se puede deshacer."
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteSession(deleting);
            await refreshWeeks();
            setDeleting(null);
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      />
    </AppLayout>
  );
}

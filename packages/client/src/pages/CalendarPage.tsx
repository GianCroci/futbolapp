import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Dumbbell, Flag, ArrowUpRight } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import api, { errorMessage } from '../services/api';
import { Overview } from './Dashboard';
import { calendarDate, today } from '../utils/dates';
export default function CalendarPage() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [error, setError] = useState('');
  const [month, setMonth] = useState(today().slice(0, 7));
  const [filter, setFilter] = useState('ALL');
  useEffect(() => {
    if (!month) return;
    const controller = new AbortController();
    setError('');
    setOverview(null);
    api
      .get<Overview>('/workspace/overview', {
        signal: controller.signal,
        params: {
          from: `${month}-01`,
          to: `${month}-${new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate()}`,
        },
      })
      .then((r) => setOverview(r.data))
      .catch((e) => {
        if (!controller.signal.aborted) setError(errorMessage(e));
      });
    return () => controller.abort();
  }, [month]);
  const events = [
    ...(overview?.sessions.map((s) => ({
      id: s.id,
      date: s.date.slice(0, 10),
      title: s.name,
      subtitle: s.team?.name || 'Entrenamiento independiente',
      type: 'TRAINING',
      url: `/entrenamientos/${s.id}`,
    })) || []),
    ...(overview?.fixtures.map((f) => ({
      id: f.id,
      date: f.date?.slice(0, 10) || '',
      title: `${f.team.name} vs. ${f.opponent}`,
      subtitle: f.location === 'VISITANTE' ? 'Visitante' : 'Local / neutral',
      type: 'MATCH',
      url: `/teams/${f.teamId}/formations/new?fixture=${f.id}`,
    })) || []),
  ]
    .filter((e) => e.date.startsWith(month) && (filter === 'ALL' || e.type === filter))
    .sort((a, b) => a.date.localeCompare(b.date));
  return (
    <AppLayout>
      <div className="page-heading">
        <div>
          <p className="eyebrow">UNA SEMANA, UNA IDEA</p>
          <h1>La agenda del equipo.</h1>
          <p>Partidos y entrenamientos, en el mismo calendario.</p>
        </div>
        <CalendarDays size={30} className="text-slate-400" />
      </div>
      <div className="panel p-5 flex flex-wrap gap-4 mb-5">
        <label>
          <span className="field-label">Mes</span>
          <input
            className="workspace-input"
            type="month"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </label>
        <label>
          <span className="field-label">Mostrar</span>
          <select
            className="workspace-input"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="ALL">Toda la actividad</option>
            <option value="MATCH">Partidos</option>
            <option value="TRAINING">Entrenamientos</option>
          </select>
        </label>
      </div>
      {error && <div className="notice-error">{error}</div>}
      <section className="panel px-6">
        {events.map((event) => (
          <div className="agenda-row" key={`${event.type}:${event.id}`}>
            <div className="date-tile">
              <strong>{calendarDate(event.date, { day: '2-digit' })}</strong>
              <span>{calendarDate(event.date, { weekday: 'short' })}</span>
            </div>
            {event.type === 'MATCH' ? (
              <Flag size={19} className="text-green-700" />
            ) : (
              <Dumbbell size={19} className="text-slate-500" />
            )}
            <div className="flex-1">
              <p className="eyebrow">{event.type === 'MATCH' ? 'PARTIDO' : 'PRÁCTICA'}</p>
              <h2 className="font-semibold text-sm mt-1">{event.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{event.subtitle}</p>
            </div>
            <Link className="icon-button" to={event.url} aria-label={`Abrir ${event.title}`}>
              <ArrowUpRight size={20} />
            </Link>
          </div>
        ))}
        {!events.length && (
          <div className="workspace-empty !border-0">
            <CalendarDays size={35} />
            <h3>{overview ? 'Un mes para preparar.' : 'Cargando agenda…'}</h3>
            <p>Cargá encuentros en el fixture o planificá una práctica para verlos acá.</p>
            <Link className="button-primary" to="/entrenamientos">
              Planificar entrenamiento
            </Link>
          </div>
        )}
      </section>
    </AppLayout>
  );
}

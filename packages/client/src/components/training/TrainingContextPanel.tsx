import { useEffect, useState } from 'react';
import { Users, MapPin, Target, Printer, Copy } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TrainingSession, TrainingWeek, Team, Player } from '../../types';
import api, { errorMessage } from '../../services/api';
import { useTrainingStore } from '../../store/trainingStore';
import { today } from '../../utils/dates';

export function TrainingContextPanel({ session }: { session: TrainingSession }) {
  const [teams, setTeams] = useState<Team[]>([]);
  const [weeks, setWeeks] = useState<TrainingWeek[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const update = useTrainingStore((s) => s.updateSession);
  const navigate = useNavigate();
  useEffect(() => {
    api
      .get<TrainingWeek[]>('/training-sessions/weeks')
      .then((r) => setWeeks(r.data))
      .catch((e) => setError(errorMessage(e)));
    api
      .get<Team[]>('/teams')
      .then((r) => setTeams(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, []);
  useEffect(() => {
    let active = true;
    setPlayers([]);
    setAttendance(Object.fromEntries(session.attendance?.map((a) => [a.playerId, a.status]) || []));
    if (session.teamId)
      api
        .get<Player[]>(`/teams/${session.teamId}/players`)
        .then((r) => {
          if (active) setPlayers(r.data);
        })
        .catch((e) => setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [session.id, session.teamId]);
  return (
    <section className="panel p-5 space-y-4">
      <div className="flex justify-between flex-wrap gap-3">
        <p className="eyebrow">CONTEXTO DE LA PRÁCTICA</p>
        <div className="flex gap-3 no-print">
          <button className="text-link" onClick={() => window.print()}>
            <Printer size={14} />
            Imprimir / PDF
          </button>
          <button
            className="text-link"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                const { data } = await api.post(`/workspace/training/${session.id}/duplicate`, {
                  date: today(),
                });
                navigate(`/entrenamientos/${data.id}`);
              } catch (e) {
                setError(errorMessage(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <Copy size={14} />
            Duplicar sesión
          </button>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <label>
          <span className="field-label flex items-center gap-2">
            <Users size={14} />
            Equipo
          </span>
          <select
            className="workspace-input"
            value={session.teamId || ''}
            onChange={(e) => void update(session.id, { teamId: e.target.value || null })}
          >
            <option value="">Planificación independiente</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label flex items-center gap-2">
            <MapPin size={14} />
            Lugar
          </span>
          <input
            key={`${session.id}:location`}
            className="workspace-input"
            defaultValue={session.location || ''}
            onBlur={(e) => void update(session.id, { location: e.target.value })}
            placeholder="Cancha, predio o punto de encuentro"
          />
        </label>
      </div>
      <label className="block">
        <span className="field-label">Semana de trabajo</span>
        <select
          aria-label="Semana de trabajo"
          className="workspace-input"
          value={session.weekId || ''}
          onChange={(e) => void update(session.id, { weekId: e.target.value || null })}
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
      <label className="block">
        <span className="field-label flex items-center gap-2">
          <Target size={14} />
          Objetivo de la sesión
        </span>
        <textarea
          key={`${session.id}:objective`}
          className="workspace-input"
          maxLength={1000}
          defaultValue={session.objective || ''}
          onBlur={(e) => void update(session.id, { objective: e.target.value })}
          placeholder="¿Qué comportamiento querés trabajar con el equipo?"
          rows={2}
        />
      </label>
      <details>
        <summary className="cursor-pointer text-xs font-semibold">
          Asistencia{' '}
          {players.length > 0 &&
            `· ${players.filter((p) => attendance[p.id] === 'PRESENT').length}/${players.length} presentes`}
        </summary>
        {session.teamId ? (
          <div className="mt-4">
            <div className="grid sm:grid-cols-2 gap-x-6">
              {players.map((p) => (
                <label
                  key={p.id}
                  className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 text-xs"
                >
                  <span>{p.name}</span>
                  <select
                    aria-label={`Asistencia de ${p.name}`}
                    className="workspace-input !w-auto !text-[10px]"
                    value={attendance[p.id] || 'PENDING'}
                    onChange={(e) => {
                      setAttendance((a) => ({ ...a, [p.id]: e.target.value }));
                      setNotice('Cambios de asistencia sin guardar');
                    }}
                  >
                    <option value="PENDING">Sin confirmar</option>
                    <option value="PRESENT">Presente</option>
                    <option value="ABSENT">Ausente</option>
                    <option value="EXCUSED">Justificado</option>
                  </select>
                </label>
              ))}
            </div>
            <button
              className="button-primary mt-4"
              disabled={busy || !players.length}
              onClick={async () => {
                setBusy(true);
                setError('');
                try {
                  await api.put(`/workspace/training/${session.id}/attendance`, {
                    attendance: players.map((p) => ({
                      playerId: p.id,
                      status: attendance[p.id] || 'PENDING',
                    })),
                  });
                  setNotice('Asistencia guardada');
                } catch (e) {
                  setError(errorMessage(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Guardar asistencia
            </button>
          </div>
        ) : (
          <p className="text-xs text-slate-500 mt-3">
            Elegí un equipo para registrar la asistencia de su plantel.
          </p>
        )}
      </details>
      {notice && (
        <p className="text-xs text-green-700" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="notice-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

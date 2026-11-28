import { useState } from 'react';
import { CalendarDays, Plus, Pencil, Trash2 } from 'lucide-react';
import { TrainingWeek, Team } from '../../types';
import { Modal } from '../common/Modal';
import { ConfirmDialog } from '../common/ConfirmDialog';
import api, { errorMessage } from '../../services/api';
import { calendarDate, today } from '../../utils/dates';

export function WorkWeeks({
  weeks,
  teams,
  selected,
  onSelect,
  onRefresh,
}: {
  weeks: TrainingWeek[];
  teams: Team[];
  selected: string;
  onSelect: (id: string) => void;
  onRefresh: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<TrainingWeek | null>(null);
  const [deleting, setDeleting] = useState<TrainingWeek | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', startDate: today(), objective: '', teamId: '' });
  const begin = (week?: TrainingWeek) => {
    setEditing(week || null);
    setForm({
      name: week?.name || `Semana ${weeks.length + 1}`,
      startDate: week?.startDate.slice(0, 10) || today(),
      objective: week?.objective || '',
      teamId: week?.teamId || '',
    });
    setError('');
    setOpen(true);
  };
  return (
    <section className="work-weeks panel" aria-label="Semanas de trabajo">
      <div className="flex flex-wrap gap-3 items-center justify-between mb-4">
        <div>
          <p className="eyebrow">PLANIFICACIÓN SEMANAL</p>
          <h2 className="font-bold text-lg mt-1">Semanas de trabajo</h2>
        </div>
        <button className="button-secondary" onClick={() => begin()}>
          <Plus size={16} />
          Crear semana
        </button>
      </div>
      <div className="flex flex-wrap gap-2 mb-4">
        <button
          className={selected === '' ? 'button-primary' : 'button-secondary'}
          aria-pressed={selected === ''}
          onClick={() => onSelect('')}
        >
          Todas las sesiones
        </button>
        <button
          className={selected === 'none' ? 'button-primary' : 'button-secondary'}
          aria-pressed={selected === 'none'}
          onClick={() => onSelect('none')}
        >
          Sin semana
        </button>
      </div>
      {weeks.length ? (
        <div className="work-week-grid">
          {weeks.map((week) => (
            <article
              key={week.id}
              className={`work-week ${selected === week.id ? 'is-selected' : ''}`}
            >
              <button
                className="work-week-open"
                aria-pressed={selected === week.id}
                onClick={() => onSelect(week.id)}
              >
                <span className="flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays size={15} />
                  Desde {calendarDate(week.startDate, { day: 'numeric', month: 'short' })}
                </span>
                <strong className="block text-lg mt-2">{week.name}</strong>
                <span className="block text-xs text-slate-500 mt-1">
                  {teams.find((t) => t.id === week.teamId)?.name || 'Planificación personal'}
                </span>
                {week.objective && (
                  <span className="block text-sm mt-3 work-week-objective">{week.objective}</span>
                )}
                <span className="work-week-count">{week._count?.sessions || 0} sesiones</span>
              </button>
              {week.accessRole !== 'VIEWER' && (
                <div className="work-week-actions">
                  <button
                    className="icon-button"
                    aria-label={`Editar ${week.name}`}
                    onClick={() => begin(week)}
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={`Eliminar semana ${week.name}`}
                    onClick={() => setDeleting(week)}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          Creá “Semana 1” y agregá las sesiones de cada día. También podés trabajar sin agruparlas.
        </p>
      )}
      {error && (
        <p className="notice-error mt-3" role="alert">
          {error}
        </p>
      )}
      <Modal
        isOpen={open}
        onClose={() => !busy && setOpen(false)}
        title={editing ? 'Editar semana' : 'Crear semana de trabajo'}
      >
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError('');
            try {
              const { data } = editing
                ? await api.put<TrainingWeek>(`/training-sessions/weeks/${editing.id}`, form)
                : await api.post<TrainingWeek>('/training-sessions/weeks', {
                    ...form,
                    teamId: form.teamId || null,
                  });
              await onRefresh();
              onSelect(data.id);
              setOpen(false);
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label className="block">
            <span className="field-label">Nombre de la semana</span>
            <input
              required
              maxLength={200}
              className="workspace-input"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">Inicio de semana</span>
            <input
              required
              type="date"
              className="workspace-input"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">Equipo de la semana</span>
            <select
              disabled={!!editing}
              className="workspace-input"
              value={form.teamId}
              onChange={(e) => setForm({ ...form, teamId: e.target.value })}
            >
              <option value="">Planificación personal</option>
              {teams
                .filter((t) => t.accessRole !== 'VIEWER')
                .map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
            </select>
          </label>
          <label className="block">
            <span className="field-label">Objetivo semanal (opcional)</span>
            <textarea
              rows={3}
              maxLength={1000}
              className="workspace-input"
              placeholder="Ej.: Mejorar la presión tras pérdida"
              value={form.objective}
              onChange={(e) => setForm({ ...form, objective: e.target.value })}
            />
          </label>
          {error && (
            <p role="alert" className="notice-error">
              {error}
            </p>
          )}
          <button className="button-primary w-full" disabled={busy}>
            {busy ? 'Guardando…' : editing ? 'Guardar semana' : 'Crear semana'}
          </button>
        </form>
      </Modal>
      <ConfirmDialog
        isOpen={!!deleting}
        onClose={() => setDeleting(null)}
        title="Eliminar semana"
        message="Se eliminará la agrupación. Las sesiones, sus etapas y diagramas se conservarán en “Sin semana”."
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await api.delete(`/training-sessions/weeks/${deleting.id}`);
            await onRefresh();
            if (selected === deleting.id) onSelect('none');
            setDeleting(null);
          } catch (e) {
            setError(errorMessage(e));
          }
        }}
      />
    </section>
  );
}

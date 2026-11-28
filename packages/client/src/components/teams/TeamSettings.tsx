import { useState } from 'react';
import { Settings2 } from 'lucide-react';
import { Modal } from '../common/Modal';
import { Team } from '../../types';
import api, { errorMessage } from '../../services/api';
export function TeamSettings({ team, refresh }: { team: Team; refresh: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    season: team.season || String(new Date().getFullYear()),
    competition: team.competition || '',
    matchDuration: team.matchDuration || 90,
    starters: team.starters || 11,
    maxSubs: team.maxSubs ?? 12,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (team.accessRole === 'VIEWER') return null;
  return (
    <>
      <button
        className="button-secondary"
        onClick={() => {
          setForm({
            season: team.season || '',
            competition: team.competition || '',
            matchDuration: team.matchDuration || 90,
            starters: team.starters || 11,
            maxSubs: team.maxSubs ?? 12,
          });
          setOpen(true);
        }}
      >
        <Settings2 size={15} />
        Temporada y reglas
      </button>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Temporada y reglas del equipo">
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await api.patch(`/workspace/teams/${team.id}/settings`, form);
              refresh();
              setOpen(false);
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <p className="text-xs text-slate-500 leading-relaxed">
            Estas reglas se usan en nuevas formaciones. Las anteriores conservan su temporada y
            duración.
          </p>
          <label className="block">
            <span className="field-label">Temporada</span>
            <input
              required
              className="workspace-input"
              maxLength={40}
              value={form.season}
              onChange={(e) => setForm({ ...form, season: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="field-label">Competencia</span>
            <input
              className="workspace-input"
              value={form.competition}
              onChange={(e) => setForm({ ...form, competition: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label>
              <span className="field-label">Titulares</span>
              <input
                type="number"
                min={5}
                max={11}
                className="workspace-input"
                value={form.starters}
                onChange={(e) => setForm({ ...form, starters: Number(e.target.value) })}
              />
            </label>
            <label>
              <span className="field-label">Suplentes</span>
              <input
                type="number"
                min={0}
                max={15}
                className="workspace-input"
                value={form.maxSubs}
                onChange={(e) => setForm({ ...form, maxSubs: Number(e.target.value) })}
              />
            </label>
            <label>
              <span className="field-label">Minutos</span>
              <input
                type="number"
                min={10}
                max={150}
                className="workspace-input"
                value={form.matchDuration}
                onChange={(e) => setForm({ ...form, matchDuration: Number(e.target.value) })}
              />
            </label>
          </div>
          {error && <p className="notice-error">{error}</p>}
          <button className="button-primary w-full" disabled={busy}>
            {busy ? 'Guardando…' : 'Guardar reglas'}
          </button>
        </form>
      </Modal>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Modal } from '../common/Modal';
import { Player, FormationPlayer } from '../../types';
import { PLAYER_POSITIONS } from './PlayerForm';
import api, { errorMessage } from '../../services/api';
import { calendarDate } from '../../utils/dates';
interface Profile extends Player {
  formations?: (FormationPlayer & {
    formation: { id: string; name: string; matchDate: string; status: string; season: string };
  })[];
}
export function PlayerProfile({
  player,
  onClose,
  refresh,
}: {
  player: Player | null;
  onClose: () => void;
  refresh: () => void;
}) {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    setProfile(null);
    setError('');
    setSaved(false);
    let active = true;
    if (player)
      api
        .get<Profile>(`/players/${player.id}/history?teamId=${encodeURIComponent(player.teamId)}`)
        .then((r) => {
          if (active) setProfile(r.data);
        })
        .catch((e) => setError(errorMessage(e)));
    return () => {
      active = false;
    };
  }, [player?.id]);
  return (
    <Modal isOpen={!!player} onClose={onClose} title={player?.name || 'Ficha del jugador'}>
      {error && <p className="notice-error">{error}</p>}
      {profile ? (
        <div className="space-y-4">
          <p className="eyebrow">DISPONIBILIDAD Y EVOLUCIÓN</p>
          <label className="block">
            <span className="field-label">Estado deportivo</span>
            <select
              className="workspace-input"
              value={profile.availability || 'AVAILABLE'}
              onChange={(e) => {
                setProfile({ ...profile, availability: e.target.value });
                setSaved(false);
              }}
            >
              <option value="AVAILABLE">Disponible</option>
              <option value="DOUBTFUL">En duda</option>
              <option value="UNAVAILABLE">No disponible</option>
              <option value="SUSPENDED">Suspendido</option>
            </select>
          </label>
          <label className="block">
            <span className="field-label">Pierna hábil</span>
            <select
              className="workspace-input"
              value={profile.preferredFoot || ''}
              onChange={(e) => setProfile({ ...profile, preferredFoot: e.target.value || null })}
            >
              <option value="">Sin registrar</option>
              <option value="RIGHT">Derecha</option>
              <option value="LEFT">Izquierda</option>
              <option value="BOTH">Ambas</option>
            </select>
          </label>
          <details>
            <summary className="text-xs font-semibold cursor-pointer">
              Posiciones alternativas
            </summary>
            <div className="grid gap-2 mt-3">
              {PLAYER_POSITIONS.map((p) => (
                <label key={p.value} className="text-xs flex gap-2">
                  <input
                    type="checkbox"
                    checked={profile.alternatePositions?.includes(p.value) || false}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        alternatePositions: e.target.checked
                          ? [...(profile.alternatePositions || []), p.value]
                          : profile.alternatePositions?.filter((v) => v !== p.value),
                      })
                    }
                  />
                  {p.label}
                </label>
              ))}
            </div>
          </details>
          <label className="block">
            <span className="field-label">Observaciones del cuerpo técnico</span>
            <textarea
              className="workspace-input"
              rows={3}
              maxLength={5000}
              value={profile.notes || ''}
              onChange={(e) => setProfile({ ...profile, notes: e.target.value })}
            />
          </label>
          <button
            className="button-primary w-full"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError('');
              try {
                await api.patch(
                  `/players/${player!.id}/profile?teamId=${encodeURIComponent(player!.teamId)}`,
                  {
                    availability: profile.availability,
                    preferredFoot: profile.preferredFoot,
                    alternatePositions: profile.alternatePositions,
                    notes: profile.notes,
                  },
                );
                refresh();
                setSaved(true);
              } catch (e) {
                setError(errorMessage(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Guardando…' : 'Guardar ficha'}
          </button>
          {saved && (
            <p className="text-xs text-green-700" role="status">
              Ficha actualizada
            </p>
          )}
          <div className="border-t border-slate-200 pt-4">
            <h3 className="text-sm font-bold mb-3">Historial de formaciones</h3>
            {profile.formations?.length ? (
              profile.formations.map((fp) => (
                <Link
                  onClick={onClose}
                  className="draft-row"
                  key={fp.id}
                  to={`/teams/${player!.teamId}/formations/view/${fp.formation.id}`}
                >
                  <span>
                    <small>
                      {calendarDate(fp.formation.matchDate)} · {fp.formation.season} ·{' '}
                      {fp.formation.status === 'PLAYED' ? 'Jugada' : 'Planificación'}
                    </small>
                    <strong>{fp.formation.name}</strong>
                  </span>
                  <span className="text-xs">{fp.rating != null ? `${fp.rating}/10` : '—'}</span>
                </Link>
              ))
            ) : (
              <p className="text-xs text-slate-500">Todavía no tiene formaciones registradas.</p>
            )}
          </div>
        </div>
      ) : (
        !error && <p className="text-xs text-slate-500">Cargando ficha…</p>
      )}
    </Modal>
  );
}

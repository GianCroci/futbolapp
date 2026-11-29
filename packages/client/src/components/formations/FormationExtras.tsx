import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Copy, Film, ExternalLink } from 'lucide-react';
import { Formation } from '../../types';
import api, { errorMessage } from '../../services/api';
export function FormationExtras({
  formation,
  refresh,
}: {
  formation: Formation;
  refresh: () => void;
}) {
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [video, setVideo] = useState(formation.videoUrl || '');
  const [notes, setNotes] = useState(formation.videoNotes || '');
  const readOnly = formation.accessRole === 'VIEWER';
  return (
    <section className="panel p-5 my-5 space-y-5">
      <div className="flex flex-wrap justify-between gap-4">
        <label>
          <span className="field-label">Estado de la formación</span>
          <select
            disabled={busy || readOnly}
            className="workspace-input"
            value={formation.status || 'DRAFT'}
            onChange={async (e) => {
              setBusy(true);
              setError('');
              try {
                await api.patch(`/formations/${formation.id}?teamId=${encodeURIComponent(formation.teamId)}`, {
                  status: e.target.value,
                });
                refresh();
              } catch (e) {
                setError(errorMessage(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            <option value="DRAFT">Borrador</option>
            <option value="PLANNED">Planificada</option>
            <option value="PLAYED">Jugada · incluir en estadísticas</option>
          </select>
        </label>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500">
            {formation.season} · {formation.duration || 90} minutos ·{' '}
            {formation.location === 'VISITANTE' ? 'Visitante' : 'Local / neutral'}
          </span>
          {!readOnly && (
            <button
              className="button-secondary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const { data } = await api.post(
                    `/formations/${formation.id}/duplicate?teamId=${encodeURIComponent(formation.teamId)}`,
                  );
                  navigate(`/teams/${formation.teamId}/formations/edit/${data.id}`);
                } catch (e) {
                  setError(errorMessage(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Copy size={15} />
              Duplicar como borrador
            </button>
          )}
        </div>
      </div>
      <details>
        <summary className="text-xs font-semibold cursor-pointer">
          <Film size={15} className="inline mr-2" />
          Video y observaciones del rival
        </summary>
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="field-label">Enlace del video</span>
            <input
              disabled={readOnly}
              className="workspace-input"
              type="url"
              placeholder="https://…"
              value={video}
              onChange={(e) => setVideo(e.target.value)}
            />
          </label>
          {formation.videoUrl && (
            <a
              className="text-link"
              href={formation.videoUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              <ExternalLink size={13} />
              Abrir video
            </a>
          )}
          <label className="block">
            <span className="field-label">Marcas de tiempo y observaciones</span>
            <textarea
              disabled={readOnly}
              className="workspace-input"
              rows={4}
              maxLength={10000}
              placeholder="03:20 — Recuperación tras pérdida.\n18:45 — Espacio detrás del lateral rival."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          {!readOnly && (
            <button
              className="button-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api.patch(`/formations/${formation.id}?teamId=${encodeURIComponent(formation.teamId)}`, {
                    videoUrl: video || null,
                    videoNotes: notes || null,
                  });
                  refresh();
                } catch (e) {
                  setError(errorMessage(e));
                } finally {
                  setBusy(false);
                }
              }}
            >
              Guardar análisis de video
            </button>
          )}
        </div>
      </details>
      {error && (
        <p className="notice-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

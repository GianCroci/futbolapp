import { useEffect, useState } from 'react';
import { Link as LinkIcon, Copy, Users } from 'lucide-react';
import api, { errorMessage } from '../../services/api';
interface Response {
  playerId: string;
  status: string;
}
interface PersonalLink {
  playerId: string;
  name: string;
  token: string;
}
export function CallupPanel({
  formationId,
  names,
}: {
  formationId: string;
  names: Record<string, string>;
}) {
  const [responses, setResponses] = useState<Response[]>([]);
  const [links, setLinks] = useState<PersonalLink[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState('');
  const load = () =>
    api
      .get<Response[]>(`/collaboration/formations/${formationId}/callups`)
      .then((r) => setResponses(r.data))
      .catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    void load();
  }, [formationId]);
  return (
    <section className="panel p-5 my-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="eyebrow">DISPONIBILIDAD PARA EL PARTIDO</p>
          <h2 className="font-bold text-lg mt-2 flex gap-2 items-center">
            <Users size={18} />
            Confirmaciones
          </h2>
          <p className="text-xs text-slate-500 mt-2">
            Cada jugador recibe su propio enlace. Generarlos de nuevo invalida los anteriores.
          </p>
        </div>
        <button
          className="button-secondary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const { data } = await api.post<PersonalLink[]>(
                `/collaboration/formations/${formationId}/callups`,
              );
              setLinks(data);
              await load();
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <LinkIcon size={15} />
          Generar enlaces personales
        </button>
      </div>
      <div className="grid sm:grid-cols-2 gap-x-6 mt-4">
        {responses.map((response) => {
          const link = links.find((l) => l.playerId === response.playerId);
          return (
            <div
              key={response.playerId}
              className="flex items-center gap-3 py-3 border-b border-slate-100 text-xs"
            >
              <span className="flex-1">{names[response.playerId] || 'Jugador'}</span>
              <span
                className={response.status === 'CONFIRMED' ? 'text-green-700' : 'text-slate-500'}
              >
                {response.status === 'CONFIRMED'
                  ? 'Confirmó'
                  : response.status === 'DECLINED'
                    ? 'No asiste'
                    : 'Sin respuesta'}
              </span>
              {link && (
                <button
                  className="icon-button"
                  aria-label={`Copiar enlace de ${link.name}`}
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(
                        `${window.location.origin}/convocatoria/${link.token}`,
                      );
                      setCopied(link.name);
                    } catch {
                      setError(
                        'No se pudo copiar el enlace. Habilitá el portapapeles del navegador.',
                      );
                    }
                  }}
                >
                  <Copy size={14} />
                </button>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 mt-4">
        <button className="text-link" onClick={() => void load()}>
          Actualizar respuestas
        </button>
        {responses.length > 0 && (
          <button
            className="text-link"
            onClick={async () => {
              try {
                await api.delete(`/collaboration/formations/${formationId}/callups`);
                setLinks([]);
                setResponses([]);
              } catch (e) {
                setError(errorMessage(e));
              }
            }}
          >
            Revocar enlaces
          </button>
        )}
      </div>
      {copied && (
        <p role="status" className="text-xs text-green-700 mt-3">
          Enlace de {copied} copiado.
        </p>
      )}
      {error && <p className="notice-error mt-4">{error}</p>}
    </section>
  );
}

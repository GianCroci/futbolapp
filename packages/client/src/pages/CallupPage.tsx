import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Goal, Check, X } from 'lucide-react';
import api, { errorMessage } from '../services/api';
import { calendarDate } from '../utils/dates';
interface Callup {
  player: string;
  formation: { name: string; opponent: string | null; matchDate: string | null };
  status: string;
}
export default function CallupPage() {
  const { token } = useParams();
  const [callup, setCallup] = useState<Callup | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api
      .get<Callup>(`/public/callups/${token}`)
      .then((r) => setCallup(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [token]);
  const respond = async (status: string) => {
    setBusy(true);
    setError('');
    try {
      await api.post(`/public/callups/${token}`, { status });
      setCallup((c) => (c ? { ...c, status } : c));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="public-response">
      <div className="public-response-card">
        <Goal size={32} className="text-green-700 mb-8" />
        <p className="eyebrow">CONVOCATORIA PERSONAL</p>
        <h1>{callup ? `${callup.player}, ¿contamos con vos?` : 'Tu próximo partido.'}</h1>
        {error && <div className="notice-error">{error}</div>}
        {callup && (
          <>
            <div className="panel p-5 my-6">
              <strong>
                {callup.formation.opponent
                  ? `vs. ${callup.formation.opponent}`
                  : callup.formation.name}
              </strong>
              <p className="!mb-0">
                {calendarDate(callup.formation.matchDate, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })}
              </p>
            </div>
            {callup.status !== 'PENDING' && (
              <p role="status" className="notice-success mb-5">
                Respuesta guardada:{' '}
                {callup.status === 'CONFIRMED' ? 'vas a estar presente' : 'no podés asistir'}. Podés
                cambiarla.
              </p>
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                className="button-primary"
                disabled={busy}
                onClick={() => respond('CONFIRMED')}
              >
                <Check size={17} />
                Cuenten conmigo
              </button>
              <button
                className="button-secondary"
                disabled={busy}
                onClick={() => respond('DECLINED')}
              >
                <X size={17} />
                No puedo asistir
              </button>
            </div>
            <p className="!text-[10px] !mt-6">
              Este enlace permite responder únicamente por tu convocatoria. Evitá compartirlo con
              otras personas.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

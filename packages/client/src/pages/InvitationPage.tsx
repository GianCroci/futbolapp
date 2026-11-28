import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth0 } from '@auth0/auth0-react';
import { Goal, Users } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import api, { errorMessage } from '../services/api';
export default function InvitationPage() {
  const { token } = useParams();
  const auth = useAuth0();
  const session = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <div className="public-response">
      <div className="public-response-card">
        <Goal size={32} className="text-green-700 mb-8" />
        <p className="eyebrow">CUERPO TÉCNICO</p>
        <h1>Hay un lugar para vos.</h1>
        <p>
          Te invitaron a colaborar con un equipo en FutbolApp. Iniciá sesión y aceptá el acceso.
        </p>
        {error && <div className="notice-error">{error}</div>}
        <button
          className="button-primary w-full"
          disabled={busy || session.isLoading}
          onClick={async () => {
            if (!auth.isAuthenticated) {
              void auth.loginWithRedirect({ appState: { returnTo: `/invitacion/${token}` } });
              return;
            }
            setBusy(true);
            try {
              const { data } = await api.post('/collaboration/accept', { token });
              navigate(`/teams/${data.teamId}`);
            } catch (e) {
              setError(errorMessage(e));
            } finally {
              setBusy(false);
            }
          }}
        >
          <Users size={17} />
          {busy
            ? 'Aceptando…'
            : auth.isAuthenticated
              ? 'Aceptar invitación'
              : 'Iniciar sesión para aceptar'}
        </button>
      </div>
    </div>
  );
}

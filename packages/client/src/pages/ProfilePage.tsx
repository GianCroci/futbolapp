import { useEffect, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';
import type { AccountPlanUsage } from '@futbolapp/contracts';
import { KeyRound, UserRound } from 'lucide-react';
import { AppLayout } from '../components/layout/AppLayout';
import { AccountPlanCard } from '../components/teams/AccountPlanCard';
import { useAuth } from '../hooks/useAuth';
import api, { errorMessage } from '../services/api';

export default function ProfilePage() {
  const { user } = useAuth();
  const { user: identity } = useAuth0();
  const passwordAccount = identity?.sub?.startsWith('auth0|');
  const googleAccount = identity?.sub?.startsWith('google-oauth2|');
  const [usage, setUsage] = useState<AccountPlanUsage | null>(null);
  const [planError, setPlanError] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    api
      .get<AccountPlanUsage>('/auth/plan', { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) setUsage(data);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setPlanError(errorMessage(err));
      });
    return () => controller.abort();
  }, []);

  async function sendReset() {
    if (sending || sent) return;
    setSending(true);
    setError('');
    try {
      await api.post('/auth/password-reset');
      setSent(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSending(false);
    }
  }

  const email = user?.email && !user.email.endsWith('@identity.local') ? user.email : null;
  return (
    <AppLayout>
      <header className="page-heading">
        <div>
          <p className="eyebrow">TU CUENTA</p>
          <h1>Mi perfil</h1>
          <p>Consultá tus datos y gestioná cómo ingresás a FutbolApp.</p>
        </div>
      </header>
      <div className="grid gap-4 mb-5 lg:grid-cols-2">
        <section className="panel p-5" aria-labelledby="profile-details">
          <div className="flex gap-3 items-center mb-4">
            <div className="grid size-11 place-items-center rounded-lg bg-slate-100 text-slate-700">
              <UserRound size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow">IDENTIDAD</p>
              <h2 className="font-bold" id="profile-details">
                Datos de la cuenta
              </h2>
            </div>
          </div>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-slate-600">Nombre</dt>
              <dd className="break-words font-semibold">{user?.name || 'Sin nombre registrado'}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Correo electrónico</dt>
              <dd className="break-words font-semibold">{email || 'No disponible'}</dd>
            </div>
            <div>
              <dt className="text-slate-600">Método de acceso</dt>
              <dd className="font-semibold">
                {passwordAccount
                  ? 'Correo y contraseña'
                  : googleAccount
                    ? 'Google'
                    : 'Proveedor de identidad'}
              </dd>
            </div>
          </dl>
        </section>
        <section className="panel p-5" aria-labelledby="profile-password">
          <div className="flex gap-3 items-center mb-4">
            <div className="grid size-11 place-items-center rounded-lg bg-emerald-50 text-emerald-800">
              <KeyRound size={22} aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow">SEGURIDAD</p>
              <h2 className="font-bold" id="profile-password">
                Contraseña
              </h2>
            </div>
          </div>
          {passwordAccount ? (
            <>
              <p className="text-sm text-slate-600">
                Pedí un enlace para cambiar o restablecer la contraseña. Vas a elegir la nueva
                contraseña en una pantalla segura.
              </p>
              <button
                className="button-primary mt-4"
                type="button"
                disabled={sending || sent}
                onClick={() => void sendReset()}
              >
                {sending ? 'Solicitando…' : 'Solicitar enlace de cambio'}
              </button>
              {sent && (
                <p className="notice-success mt-3" role="status">
                  Solicitud recibida. Revisá el correo de tu cuenta y la carpeta de spam.
                </p>
              )}
              {error && (
                <p className="notice-error mt-3" role="alert">
                  {error}
                </p>
              )}
            </>
          ) : (
            <p className="text-sm text-slate-600">
              {googleAccount
                ? 'Ingresás con Google. Cambiá tu contraseña desde tu cuenta de Google.'
                : 'Cambiá la contraseña desde el proveedor con el que iniciás sesión.'}
            </p>
          )}
        </section>
      </div>
      {usage && <AccountPlanCard usage={usage} />}
      {planError && (
        <p className="notice-error" role="alert">
          No pudimos consultar tu plan. {planError}
        </p>
      )}
    </AppLayout>
  );
}

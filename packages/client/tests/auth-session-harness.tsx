// Development-only test entry. Uses the real Auth0 SDK with fictitious cached tokens.
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Auth0Provider } from '@auth0/auth0-react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { TabSessionCache } from '../src/services/authSessionCache';
import { ProtectedRoute } from '../src/components/layout/ProtectedRoute';
import { AppLayout } from '../src/components/layout/AppLayout';
import { useDraft } from '../src/hooks/useDraft';
import '../src/index.css';

const domain = 'auth-session.test',
  clientId = 'responsive-test-client',
  audience = 'https://api.session.test';
const cache = new TabSessionCache(domain, clientId);
const params = new URLSearchParams(location.search);
if (params.has('seed')) {
  const now = Math.floor(Date.now() / 1000),
    expiresAt = now + 3600;
  const user = {
    sub: 'auth0|responsive-test',
    name: 'Cuenta de prueba',
    email: 'coach@example.test',
  };
  cache.set('@@auth0spajs@@::' + clientId + '::@@user@@', {
    id_token: 'fictitious-id-token',
    decodedToken: {
      user,
      claims: {
        __raw: 'fictitious-id-token',
        sub: user.sub,
        aud: clientId,
        iss: 'https://' + domain + '/',
        iat: now,
        exp: expiresAt,
      },
    },
  });
  cache.set(
    '@@auth0spajs@@::' + clientId + '::' + audience + '::openid profile email offline_access',
    {
      expiresAt,
      body: {
        access_token: 'fictitious-access-token',
        expires_in: 3600,
        client_id: clientId,
        audience,
        scope: 'openid profile email offline_access',
      },
    },
  );
  document.cookie = 'auth0.' + clientId + '.is.authenticated=true; path=/; SameSite=Lax';
  params.delete('seed');
  history.replaceState({}, '', location.pathname + (params.size ? '?' + params : ''));
}
function Workspace() {
  const [note, setNote] = useState('');
  const draft = useDraft('futbolapp:draft:responsive-test', note, true, !!note, setNote);
  return (
    <AppLayout>
      <h1>Sesión activa</h1>
      <label>
        Nota de entrenamiento
        <input
          aria-label="Nota de entrenamiento"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {draft.recovery && <button onClick={draft.restore}>Recuperar nota</button>}
    </AppLayout>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Auth0Provider
      domain={domain}
      clientId={clientId}
      cache={cache}
      useRefreshTokens
      useRefreshTokensFallback
      authorizationParams={{
        audience,
        scope: 'openid profile email',
        redirect_uri: location.origin + '/callback',
      }}
    >
      <MemoryRouter initialEntries={['/entrenamientos/test-session']}>
        <Routes>
          <Route
            path="/entrenamientos/test-session"
            element={
              <ProtectedRoute>
                <Workspace />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<h1>Ingreso requerido</h1>} />
        </Routes>
      </MemoryRouter>
    </Auth0Provider>
  </StrictMode>,
);

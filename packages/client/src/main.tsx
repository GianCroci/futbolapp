import React from 'react';
import ReactDOM from 'react-dom/client';
import { Auth0Provider } from '@auth0/auth0-react';
import App from './App';
import './index.css';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { authSessionCache } from './services/authSessionCache';

const auth0Domain = import.meta.env.VITE_AUTH0_DOMAIN || '';
const auth0ClientId = import.meta.env.VITE_AUTH0_CLIENT_ID || '';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Auth0Provider
      domain={auth0Domain}
      clientId={auth0ClientId}
      authorizationParams={{
        redirect_uri: window.location.origin + '/callback',
        audience: import.meta.env.VITE_AUTH0_AUDIENCE,
        ui_locales: 'es',
      }}
      cache={authSessionCache}
      useRefreshTokens
      useRefreshTokensFallback
      onRedirectCallback={(state) => {
        if (state?.returnTo?.startsWith('/') && !state.returnTo.startsWith('//'))
          sessionStorage.setItem('futbolapp:returnTo', state.returnTo);
        window.history.replaceState({}, '', '/callback');
      }}
    >
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </Auth0Provider>
  </React.StrictMode>,
);

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });

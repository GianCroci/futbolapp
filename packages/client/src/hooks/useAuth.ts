import { useAuth0 } from '@auth0/auth0-react';
import { useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import api, { setTokenProvider, errorMessage } from '../services/api';

let pendingIdentity = '';
let syncVersion = 0;
let syncedIdentity = '';
export function useAuth() {
  const auth = useAuth0();
  const state = useAuthStore();
  useEffect(() => {
    if (auth.isLoading || auth.error) return;
    if (!auth.isAuthenticated) {
      syncVersion++;
      pendingIdentity = '';
      useAuthStore.getState().logout();
      setTokenProvider(null);
      syncedIdentity = '';
      window.dispatchEvent(new Event('futbolapp:logout'));
      return;
    }
    const identity = auth.user?.sub || '';
    setTokenProvider(() => auth.getAccessTokenSilently());
    if (!identity || syncedIdentity === identity || pendingIdentity === identity) return;
    const version = ++syncVersion;
    pendingIdentity = identity;
    useAuthStore.getState().setLoading(true);
    void (async () => {
      try {
        const token = await auth.getAccessTokenSilently();
        if (version !== syncVersion) return;
        useAuthStore.getState().setAccessToken(token);
        const { data } = await api.get('/auth/me');
        if (version !== syncVersion) return;
        useAuthStore.getState().setUser({
          ...data,
          name: auth.user?.name || data.name,
          email: auth.user?.email || data.email,
          picture: auth.user?.picture || data.picture,
        });
        useAuthStore.getState().setError(null);
        syncedIdentity = identity;
      } catch (error) {
        if (version === syncVersion)
          useAuthStore
            .getState()
            .setError(
              errorMessage(
                error,
                'No se pudo conectar con tu cuenta. Recargá para volver a intentar.',
              ),
            );
      } finally {
        if (version === syncVersion) {
          useAuthStore.getState().setLoading(false);
          pendingIdentity = '';
        }
      }
    })();
  }, [auth.isLoading, auth.isAuthenticated, auth.user?.sub, auth.getAccessTokenSilently]);
  return {
    user: state.user,
    isLoading: auth.isLoading || state.isLoading,
    error: auth.error ?? state.error,
    isAuthenticated: auth.isAuthenticated,
    login: () => auth.loginWithRedirect(),
    logout: () => {
      syncVersion++;
      pendingIdentity = '';
      syncedIdentity = '';
      setTokenProvider(null);
      useAuthStore.getState().logout();
      window.dispatchEvent(new Event('futbolapp:logout'));
      try {
        for (const key of Object.keys(localStorage))
          if (key.startsWith('futbolapp:insights:') || key === 'auth_access_token')
            localStorage.removeItem(key);
      } catch {
        /* Logout remains available when browser storage is disabled. */
      }
      void auth.logout({ logoutParams: { returnTo: window.location.origin } });
    },
  };
}

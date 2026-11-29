import axios from 'axios';
import { translateSpringRoute } from './springRoutes';

let tokenProvider: (() => Promise<string>) | null = null;
let sessionGeneration = 0;
export function setTokenProvider(provider: (() => Promise<string>) | null) {
  if (tokenProvider && !provider) sessionGeneration++;
  tokenProvider = provider;
}
const api = axios.create({
  baseURL: '/api',
  timeout: 35000,
  headers: { 'Content-Type': 'application/json' },
});
api.interceptors.request.use(async (config) => {
  if (import.meta.env.MODE === 'spring' && config.url) {
    const { url, scopeKeys } = translateSpringRoute(config.method ?? 'get', config.url);
    config.url = url;
    if (scopeKeys.length && config.params instanceof URLSearchParams) {
      const params = new URLSearchParams(config.params);
      scopeKeys.forEach((key) => params.delete(key));
      config.params = params;
    } else if (scopeKeys.length && config.params) {
      config.params = Object.fromEntries(
        Object.entries(config.params).filter(([key]) => !scopeKeys.includes(key)),
      );
    }
  }
  (config as typeof config & { generation: number }).generation = sessionGeneration;
  if (tokenProvider) config.headers.Authorization = `Bearer ${await tokenProvider()}`;
  if ((config as typeof config & { generation: number }).generation !== sessionGeneration)
    throw new axios.CanceledError('La sesión cambió');
  return config;
});
api.interceptors.response.use((response) => {
  if (
    (response.config as typeof response.config & { generation: number }).generation !==
    sessionGeneration
  )
    throw new axios.CanceledError('La sesión cambió');
  return response;
});
export function errorMessage(
  error: unknown,
  fallback = 'No se pudo completar la operación. Intentá nuevamente.',
) {
  return axios.isAxiosError(error)
    ? error.response?.data?.error || fallback
    : error instanceof Error
      ? error.message
      : fallback;
}
export default api;

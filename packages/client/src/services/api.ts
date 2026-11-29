import axios from 'axios';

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

import { beforeEach, expect, it, vi } from 'vitest';
import axios from 'axios';
import { requestPasswordReset } from '../src/services/passwordReset.service';

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), isAxiosError: vi.fn() } }));
vi.mock('../src/config/auth0', () => ({
  auth0Config: {
    domain: 'test.auth0.com',
    clientId: 'spa',
    databaseConnection: 'Database',
  },
}));

beforeEach(() => vi.clearAllMocks());

it('usa exclusivamente el correo de Auth0 vinculado al token y limita reenvíos', async () => {
  const identity = { sub: 'auth0|person', userId: 'local-person' };
  vi.mocked(axios.get).mockResolvedValue({
    data: { sub: identity.sub, email: 'person@example.test' },
  });
  await requestPasswordReset(identity, 'Bearer token');
  expect(axios.get).toHaveBeenCalledWith(
    'https://test.auth0.com/userinfo',
    expect.objectContaining({ headers: { Authorization: 'Bearer token' } }),
  );
  expect(axios.post).toHaveBeenCalledWith(
    'https://test.auth0.com/dbconnections/change_password',
    {
      client_id: 'spa',
      connection: 'Database',
      email: 'person@example.test',
    },
    expect.anything(),
  );
  await expect(requestPasswordReset(identity, 'Bearer token')).rejects.toMatchObject({
    statusCode: 429,
  });
  expect(axios.post).toHaveBeenCalledTimes(1);
});

it('no solicita un enlace cuando Auth0 devuelve otra identidad', async () => {
  vi.mocked(axios.get).mockResolvedValue({
    data: { sub: 'auth0|someone-else', email: 'other@example.test' },
  });
  await expect(
    requestPasswordReset({ sub: 'auth0|person', userId: 'mismatched-account' }, 'Bearer token'),
  ).rejects.toMatchObject({ statusCode: 502 });
  expect(axios.post).not.toHaveBeenCalled();
});

it('no intenta cambiar contraseñas de Google', async () => {
  await expect(
    requestPasswordReset({ sub: 'google-oauth2|person', userId: 'google-account' }, 'Bearer token'),
  ).rejects.toMatchObject({ statusCode: 400 });
  expect(axios.get).not.toHaveBeenCalled();
  expect(axios.post).not.toHaveBeenCalled();
});

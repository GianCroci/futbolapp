import { beforeAll, describe, it, expect, vi } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';
import jwt from 'jsonwebtoken';
const { key } = vi.hoisted(() => ({ key: { public: '' } }));
vi.mock('jwks-rsa', () => ({
  default: () => ({
    getSigningKey: (_kid: string, callback: (e: null, value: unknown) => void) =>
      callback(null, { getPublicKey: () => key.public }),
  }),
}));
vi.mock('../src/services/auth.service', () => ({
  findOrCreateUser: async () => ({ id: 'user-id' }),
}));
import { requireAuth } from '../src/middleware/auth';
let privateKey: string;
beforeAll(() => {
  const keys = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  privateKey = keys.privateKey;
  key.public = keys.publicKey;
});
function authorize(token?: string) {
  return new Promise<number>((resolve) => {
    let status = 200;
    const response = {
      status(code: number) {
        status = code;
        return this;
      },
      json() {
        resolve(status);
      },
    };
    requireAuth(
      { headers: { authorization: token ? `Bearer ${token}` : undefined } } as never,
      response as never,
      () => resolve(200),
    );
  });
}
const sign = (audience: string, expiresIn: number = 60) =>
  jwt.sign({ sub: 'auth0|test' }, privateKey, {
    algorithm: 'RS256',
    issuer: 'https://test.auth0.com/',
    audience,
    expiresIn,
  });
describe('tokens destinados a la API', () => {
  it('admite un access token con audiencia correcta', async () =>
    expect(await authorize(sign('https://futbolapp.test/api'))).toBe(200));
  it('rechaza un ID token destinado a la SPA', async () =>
    expect(await authorize(sign('spa-client-id'))).toBe(401));
  it('rechaza un token expirado', async () =>
    expect(await authorize(sign('https://futbolapp.test/api', -1))).toBe(401));
  it('exige credenciales', async () => expect(await authorize()).toBe(401));
});

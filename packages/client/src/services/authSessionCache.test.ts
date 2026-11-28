import { beforeEach, describe, expect, it } from 'vitest';
import { TabSessionCache } from './authSessionCache';
beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
});
describe('recuperación de sesión en la misma pestaña', () => {
  it('restaura las entradas de Auth0 tras recrear el cliente, sin guardarlas en localStorage', () => {
    const entry = { body: { access_token: 'test-token' }, expiresAt: 123 };
    new TabSessionCache('tenant.test', 'client').set('@@auth0spajs@@::client::api', entry);
    const restored = new TabSessionCache('tenant.test', 'client');
    expect(restored.get('@@auth0spajs@@::client::api')).toEqual(entry);
    expect(localStorage.length).toBe(0);
  });
  it('no comparte entradas con otro cliente o tenant', () => {
    new TabSessionCache('tenant-a.test', 'client').set('token', { access_token: 'a' });
    expect(new TabSessionCache('tenant-b.test', 'client').get('token')).toBeUndefined();
    expect(new TabSessionCache('tenant-a.test', 'other').get('token')).toBeUndefined();
  });
  it('elimina la sesión para que no reaparezca al recargar y conserva borradores ajenos', () => {
    sessionStorage.setItem('draft', 'keep');
    const cache = new TabSessionCache('tenant.test', 'client');
    cache.set('access', { token: 'test' });
    cache.set('identity', { user: 'test' });
    cache.allKeys().forEach((key) => cache.remove(key));
    expect(new TabSessionCache('tenant.test', 'client').allKeys()).toEqual([]);
    expect(sessionStorage.getItem('draft')).toBe('keep');
  });
  it('tolera almacenamiento bloqueado sin interrumpir el uso ni el cierre de sesión', () => {
    const cache = new TabSessionCache('tenant.test', 'client', () => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    expect(() => cache.set('access', { token: 'test' })).not.toThrow();
    expect(cache.get('access')).toEqual({ token: 'test' });
    expect(cache.allKeys()).toEqual(['access']);
    cache.remove('access');
    expect(cache.get('access')).toBeUndefined();
  });
  it('ignora entradas corruptas en lugar de romper la inicialización', () => {
    const cache = new TabSessionCache('tenant.test', 'client');
    cache.set('access', { token: 'test' });
    sessionStorage.setItem(sessionStorage.key(0)!, '{broken');
    expect(new TabSessionCache('tenant.test', 'client').get('access')).toBeUndefined();
  });
});

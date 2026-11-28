import type { ICache } from '@auth0/auth0-react';

/** Auth0 owns token validation and expiry. This cache survives a reload in the same tab. */
export class TabSessionCache implements ICache {
  private readonly memory = new Map<string, unknown>();
  private readonly prefix: string;
  constructor(
    domain: string,
    clientId: string,
    private readonly storage = () => window.sessionStorage,
  ) {
    this.prefix =
      'futbolapp:auth0:' + encodeURIComponent(domain) + ':' + encodeURIComponent(clientId) + ':';
  }
  set<T>(key: string, value: T): void {
    this.memory.set(key, value);
    try {
      this.storage().setItem(this.prefix + key, JSON.stringify(value));
    } catch {
      /* Keep the active session in memory if storage is unavailable. */
    }
  }
  get<T>(key: string): T | undefined {
    if (this.memory.has(key)) return this.memory.get(key) as T;
    try {
      const raw = this.storage().getItem(this.prefix + key);
      return raw === null ? undefined : (JSON.parse(raw) as T);
    } catch {
      return undefined;
    }
  }
  remove(key: string): void {
    this.memory.delete(key);
    try {
      this.storage().removeItem(this.prefix + key);
    } catch {
      /* Storage can be blocked by the browser. */
    }
  }
  allKeys(): string[] {
    const keys = new Set(this.memory.keys());
    try {
      const storage = this.storage();
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index);
        if (key?.startsWith(this.prefix)) keys.add(key.slice(this.prefix.length));
      }
    } catch {
      /* The in-memory session remains usable. */
    }
    return [...keys];
  }
}

export const authSessionCache = new TabSessionCache(
  import.meta.env.VITE_AUTH0_DOMAIN || '',
  import.meta.env.VITE_AUTH0_CLIENT_ID || '',
);

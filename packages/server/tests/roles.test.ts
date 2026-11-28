import { beforeEach, describe, it, expect, vi } from 'vitest';
const { findUnique } = vi.hoisted(() => ({ findUnique: vi.fn() }));
vi.mock('../src/config/prisma', () => ({ prisma: { team: { findUnique } } }));
import { teamContext } from '../src/middleware/teamContext';
beforeEach(() => vi.resetAllMocks());
async function access(role: string | null, method = 'GET', path = '/players') {
  findUnique.mockResolvedValue({ id: 'team-a', userId: 'owner', members: role ? [{ role }] : [] });
  const req = { user: { userId: 'actor' }, params: { teamId: 'team-a' }, method, path };
  let status = 200; let next = false;
  const res = { status(code: number) { status = code; return this; }, json() {} };
  await teamContext(req as never, res as never, () => { next = true; });
  return { status, next, req };
}
describe('permisos del cuerpo técnico', () => {
  it('oculta equipos ajenos sin membresía', async () => expect(await access(null)).toMatchObject({ status: 404, next: false }));
  it('permite consultar al lector', async () => expect(await access('VIEWER')).toMatchObject({ status: 200, next: true }));
  it('impide escribir al lector', async () => expect(await access('VIEWER', 'POST')).toMatchObject({ status: 403, next: false }));
  it('permite editar al ayudante conservando identidad del actor', async () => expect(await access('EDITOR', 'PUT')).toMatchObject({ status: 200, next: true, req: { user: { userId: 'actor' }, teamOwnerId: 'owner' } }));
  it('el ayudante no puede borrar el equipo', async () => expect(await access('EDITOR', 'DELETE', '/')).toMatchObject({ status: 403, next: false }));
});

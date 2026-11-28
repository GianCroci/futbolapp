import { expect, it, vi } from 'vitest';
const { findMany } = vi.hoisted(() => ({ findMany: vi.fn() }));
vi.mock('../src/config/prisma', () => ({ prisma: { formation: { findMany } } }));
import { getTeamStats } from '../src/services/stats.service';
it('el filtro de titular no suma eventos del mismo jugador cuando fue suplente en otro partido', async () => {
  const player = { id: 'p1', name: 'Jugador', position: 'DELANTERO_CENTRO', dorsal: 9 };
  const makeMatch = (isSubstitute: boolean) => ({
    duration: 90,
    players: [{ playerId: 'p1', player, isSubstitute, rating: null }],
    substitutions: [],
    events: [{ playerId: 'p1', player, eventType: 'GOAL', minute: 30 }],
  });
  findMany.mockResolvedValue([makeMatch(false), makeMatch(true)]);
  const stats = await getTeamStats('team', null, null, { participation: 'STARTER' });
  expect(stats[0]).toMatchObject({ goals: 1, appearances: 1, totalMinutes: 90 });
});

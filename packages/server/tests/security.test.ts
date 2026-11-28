import { beforeEach, describe, it, expect, vi } from 'vitest';
const { db } = vi.hoisted(() => ({
  db: {
    team: { findFirst: vi.fn() },
    player: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
    formation: { findFirst: vi.fn(), findUniqueOrThrow: vi.fn(), create: vi.fn(), update: vi.fn() },
    formationPlayer: { deleteMany: vi.fn(), upsert: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    matchEvent: { findFirst: vi.fn(), update: vi.fn() },
    callupResponse: { deleteMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock('../src/config/prisma', () => ({ prisma: db }));
import { createFormation, updateFormation } from '../src/services/formation.service';
import { updateEvent } from '../src/services/matchEvent.service';
import { deletePlayer } from '../src/services/player.service';
const player = {
  playerId: 'p1',
  positionX: 50,
  positionY: 50,
  slotPosition: 'GK',
  isSubstitute: false,
};
const input = { name: 'Borrador', status: 'DRAFT', players: [player] };
beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation(async (fn) => fn(db));
  db.team.findFirst.mockResolvedValue({
    id: 'team-a',
    userId: 'owner-a',
    starters: 11,
    maxSubs: 12,
    matchDuration: 90,
    season: '2026',
  });
  db.player.findMany.mockResolvedValue([{ id: 'p1' }]);
  db.formation.create.mockResolvedValue({ id: 'new' });
});
describe('aislamiento de recursos', () => {
  it('no sobrescribe una formación modificada por otra persona', async () => {
    db.formation.findFirst.mockResolvedValue({
      id: 'f1',
      events: [],
      substitutions: [],
      updatedAt: new Date('2026-10-19T12:00:00Z'),
    });
    await expect(
      updateFormation('team-a', 'f1', 'owner-a', {
        ...input,
        expectedUpdatedAt: '2026-10-18T12:00:00Z',
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(db.formationPlayer.upsert).not.toHaveBeenCalled();
  });
  it('rechaza jugadores de otro equipo antes de escribir', async () => {
    db.player.findMany.mockResolvedValue([]);
    await expect(createFormation('team-a', 'owner-a', input)).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(db.formation.create).not.toHaveBeenCalled();
    expect(db.player.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ teamId: 'team-a' }) }),
    );
  });
  it('rechaza jugadores duplicados', async () => {
    await expect(
      createFormation('team-a', 'owner-a', { ...input, players: [player, player] }),
    ).rejects.toThrow();
  });
  it('permite un borrador vacío sin fixture', async () => {
    db.player.findMany.mockResolvedValue([]);
    await expect(createFormation('team-a', 'owner-a', { ...input, players: [] })).resolves.toEqual({
      id: 'new',
    });
    expect(db.formation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ fixtureEntryId: null, status: 'DRAFT' }),
      }),
    );
  });
  it('no confirma un once incompleto', async () => {
    await expect(
      createFormation('team-a', 'owner-a', { ...input, status: 'PLANNED' }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
  it('editar conserva las calificaciones de las filas existentes', async () => {
    db.formation.findFirst.mockResolvedValue({ id: 'f1', events: [], substitutions: [] });
    db.formation.update.mockResolvedValue({ id: 'f1' });
    await updateFormation('team-a', 'f1', 'owner-a', input);
    expect(db.formationPlayer.deleteMany).toHaveBeenCalledWith({
      where: { formationId: 'f1', playerId: { notIn: ['p1'] } },
    });
    const update = db.formationPlayer.upsert.mock.calls[0][0].update;
    expect(update).not.toHaveProperty('rating');
    expect(db.$transaction).toHaveBeenCalledTimes(1);
  });
  it('no quita a un jugador con eventos', async () => {
    db.formation.findFirst.mockResolvedValue({
      id: 'f1',
      events: [{ playerId: 'p2', eventType: 'GOAL', minute: null }],
      substitutions: [],
    });
    await expect(updateFormation('team-a', 'f1', 'owner-a', input)).rejects.toThrow();
    expect(db.formationPlayer.deleteMany).not.toHaveBeenCalled();
  });
  it('no modifica un evento ajeno aunque la formación de la URL sea propia', async () => {
    db.formation.findUniqueOrThrow.mockResolvedValue({
      players: [],
      substitutions: [],
      events: [],
      duration: 90,
    });
    expect(await updateEvent('own-formation', 'foreign-event', { minute: 40 })).toBeNull();
    expect(db.matchEvent.update).not.toHaveBeenCalled();
  });
  it('archivar un jugador conserva sus relaciones', async () => {
    db.player.findFirst.mockResolvedValue({ id: 'p1' });
    await deletePlayer('team-a', 'p1', 'owner-a');
    expect(db.player.update).toHaveBeenCalledWith({
      where: { id: 'p1' },
      data: { archivedAt: expect.any(Date), dorsal: null },
    });
  });
});

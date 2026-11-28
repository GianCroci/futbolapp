import { beforeEach, describe, expect, it, vi } from 'vitest';
const { db } = vi.hoisted(() => ({
  db: {
    trainingSession: { findFirst: vi.fn(), findMany: vi.fn(), update: vi.fn() },
    trainingWeek: { findFirst: vi.fn() },
    trainingStage: { findFirst: vi.fn(), update: vi.fn() },
    exerciseTemplate: { findMany: vi.fn() },
    $transaction: vi.fn(),
  },
}));
vi.mock('../src/config/prisma', () => ({ prisma: db }));
import { update, updateStage, getAllByUser } from '../src/services/training.service';
const version = new Date('2026-10-19T12:00:00Z');
beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((fn) => fn(db));
  db.trainingSession.findFirst.mockResolvedValue({
    id: 's1',
    userId: 'owner',
    teamId: null,
    updatedAt: version,
  });
  db.trainingStage.findFirst.mockResolvedValue({
    id: 'stage',
    sessionId: 's1',
    updatedAt: version,
    exercises: [],
  });
});
describe('planificación compartida y conflictos', () => {
  it('filtra por semana en el servidor y conserva el alcance de permisos', async () => {
    db.trainingSession.findMany.mockResolvedValue([]);
    await getAllByUser('owner', 24, undefined, 'week-1');
    expect(db.trainingSession.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ weekId: 'week-1', OR: expect.any(Array) }),
        orderBy: [{ date: 'asc' }, { id: 'desc' }],
      }),
    );
    await getAllByUser('owner', 24, undefined, 'none');
    expect(db.trainingSession.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ weekId: null }) }),
    );
  });
  it('permite desvincular una sesión de la semana sin eliminar contenido', async () => {
    await update('s1', 'owner', { weekId: null });
    expect(db.trainingSession.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { weekId: null } }),
    );
  });
  it('rechaza asignar una sesión a una semana ajena antes de escribir', async () => {
    db.trainingWeek.findFirst.mockResolvedValue(null);
    await expect(update('s1', 'owner', { weekId: 'foreign' })).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(db.trainingSession.update).not.toHaveBeenCalled();
  });
  it('rechaza un diagrama basado en una versión anterior antes de escribir', async () => {
    await expect(
      update('s1', 'owner', {
        expectedUpdatedAt: '2026-10-18T12:00:00Z',
        diagram: { diagrams: [] },
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(db.trainingSession.update).not.toHaveBeenCalled();
  });
  it('rechaza una etapa obsoleta sin perder la versión del servidor', async () => {
    await expect(
      updateStage('s1', 'stage', 'owner', {
        expectedUpdatedAt: '2026-10-18T12:00:00Z',
        duration: 20,
      }),
    ).rejects.toMatchObject({ statusCode: 409 });
    expect(db.trainingStage.update).not.toHaveBeenCalled();
  });
  it('conserva la copia de un ejercicio aunque se haya eliminado de la biblioteca', async () => {
    const snapshot = {
      id: 'deleted-template',
      name: 'Rondo',
      diagram: { items: [] },
      duration: 15,
    };
    db.trainingStage.findFirst.mockResolvedValue({
      id: 'stage',
      updatedAt: version,
      exercises: [snapshot],
    });
    db.exerciseTemplate.findMany.mockResolvedValue([]);
    db.trainingStage.update.mockResolvedValue({ id: 'stage' });
    await updateStage('s1', 'stage', 'owner', { exerciseIds: ['deleted-template'] });
    expect(db.trainingStage.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { exercises: [snapshot] },
        where: { id: 'stage', updatedAt: version },
      }),
    );
  });
  it('no incorpora ejercicios ajenos nuevos a una etapa', async () => {
    db.exerciseTemplate.findMany.mockResolvedValue([]);
    await expect(
      updateStage('s1', 'stage', 'owner', { exerciseIds: ['foreign-template'] }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(db.trainingStage.update).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from 'vitest';
const { db } = vi.hoisted(() => ({
  db: {
    trainingWeek: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    team: { findFirst: vi.fn() },
  },
}));
vi.mock('../src/config/prisma', () => ({ prisma: db }));
import {
  saveWeek,
  validateWeek,
  removeWeek,
  listWeeks,
} from '../src/services/trainingWeeks.service';
beforeEach(() => vi.resetAllMocks());
describe('semanas de trabajo', () => {
  it('no permite vincular una semana inaccesible ni de otro equipo', async () => {
    db.trainingWeek.findFirst.mockResolvedValue(null);
    await expect(validateWeek('u', 'foreign', null, 'u')).rejects.toMatchObject({
      statusCode: 400,
    });
    db.trainingWeek.findFirst.mockResolvedValue({ userId: 'u', teamId: 'other' });
    await expect(validateWeek('u', 'foreign', 'team', 'u')).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(db.trainingWeek.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ OR: expect.any(Array) }) }),
    );
  });
  it('rechaza crear semanas para equipos sin permiso de edición', async () => {
    db.team.findFirst.mockResolvedValue(null);
    await expect(
      saveWeek('u', { name: 'Semana 1', startDate: '2026-10-19', teamId: 'foreign' }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(db.trainingWeek.create).not.toHaveBeenCalled();
  });
  it('permite crear una semana personal vacía y luego agregar sesiones', async () => {
    await saveWeek('u', { name: ' Semana 1 ', startDate: '2026-10-19' });
    expect(db.trainingWeek.create).toHaveBeenCalledWith({
      data: {
        userId: 'u',
        teamId: null,
        name: 'Semana 1',
        startDate: new Date('2026-10-19'),
        objective: null,
      },
    });
  });
  it('no cambia el equipo de una semana existente al editarla', async () => {
    db.trainingWeek.findFirst.mockResolvedValue({ id: 'w', teamId: 'team' });
    await saveWeek('u', { name: 'Semana 2', startDate: '2026-10-26', teamId: 'other' }, 'w');
    expect(db.trainingWeek.update).toHaveBeenCalledWith({
      where: { id: 'w' },
      data: { name: 'Semana 2', startDate: new Date('2026-10-26'), objective: null },
    });
  });
  it('no elimina semanas sin permiso', async () => {
    db.trainingWeek.findFirst.mockResolvedValue(null);
    expect(await removeWeek('u', 'foreign')).toBeNull();
    expect(db.trainingWeek.delete).not.toHaveBeenCalled();
  });
  it('distingue lectores y editores al listar semanas compartidas', async () => {
    db.trainingWeek.findMany.mockResolvedValue([
      { userId: 'owner', team: { userId: 'owner', members: [{ role: 'VIEWER' }] } },
    ]);
    expect((await listWeeks('reader'))[0].accessRole).toBe('VIEWER');
  });
});

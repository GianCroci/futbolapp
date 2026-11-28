import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccountPlan } from '@futbolapp/contracts';

const db = vi.hoisted(() => ({
  $transaction: vi.fn(),
  $queryRaw: vi.fn(),
  team: { count: vi.fn(), create: vi.fn() },
  user: { findUniqueOrThrow: vi.fn() },
}));
vi.mock('../src/config/prisma', () => ({ prisma: db }));
import { createTeam, getAccountPlan } from '../src/services/team.service';

beforeEach(() => {
  vi.resetAllMocks();
  db.$transaction.mockImplementation((run) => run(db));
  db.team.create.mockResolvedValue({ id: 'new-team' });
});

describe('cupos por cuenta', () => {
  it.each<[AccountPlan, number]>([
    ['FREE', 1],
    ['SILVER', 3],
    ['GOLD', 5],
  ])('%s permite completar su cupo de %s y rechaza el plantel siguiente', async (plan, limit) => {
    db.$queryRaw.mockResolvedValue([{ plan }]);
    db.team.count.mockResolvedValueOnce(limit - 1).mockResolvedValueOnce(limit);
    await expect(createTeam('Plantel', 'owner')).resolves.toEqual({ id: 'new-team' });
    await expect(createTeam('Excedente', 'owner')).rejects.toMatchObject({ statusCode: 409 });
    expect(db.team.create).toHaveBeenCalledTimes(1);
    expect(db.team.count).toHaveBeenCalledWith({ where: { userId: 'owner' } });
  });

  it('informa los planteles existentes aunque superen el cupo', async () => {
    db.user.findUniqueOrThrow.mockResolvedValue({ plan: 'FREE', _count: { teams: 4 } });
    await expect(getAccountPlan('owner')).resolves.toEqual({
      plan: 'FREE',
      teamsUsed: 4,
      teamLimit: 1,
    });
    db.$queryRaw.mockResolvedValue([{ plan: 'FREE' }]);
    db.team.count.mockResolvedValue(4);
    await expect(createTeam('Excedente', 'owner')).rejects.toMatchObject({ statusCode: 409 });
    expect(db.team.create).not.toHaveBeenCalled();
  });
});

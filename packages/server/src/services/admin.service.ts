import { Prisma } from '@prisma/client';
import type { AccountPlan } from '@futbolapp/contracts';
import { prisma } from '../config/prisma';

const PAGE_SIZE = 25;
export async function listAccounts(query: string, activeOnly: boolean, page: number) {
  const activeSince = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const where: Prisma.UserWhereInput = {
    ...(activeOnly && { lastSeenAt: { gte: activeSince } }),
    ...(query && {
      OR: [
        { name: { contains: query, mode: 'insensitive' } },
        { email: { contains: query, mode: 'insensitive' } },
      ],
    }),
  };
  const [users, total, active] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE + 1,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      select: {
        id: true,
        name: true,
        email: true,
        plan: true,
        lastSeenAt: true,
        _count: { select: { teams: true } },
      },
    }),
    prisma.user.count(),
    prisma.user.count({ where: { lastSeenAt: { gte: activeSince } } }),
  ]);
  return { users: users.slice(0, PAGE_SIZE), hasNext: users.length > PAGE_SIZE, total, active };
}

export async function changeAccountPlan(
  actorId: string,
  targetId: string,
  plan: AccountPlan,
  expectedPlan: AccountPlan,
) {
  return prisma.$transaction(async (tx) => {
    const [current] = await tx.$queryRaw<{ plan: AccountPlan }[]>`
      SELECT "plan" FROM "User" WHERE "id" = ${targetId} FOR UPDATE
    `;
    if (!current) throw Object.assign(new Error('Cuenta no encontrada'), { statusCode: 404 });
    if (current.plan === plan) return { plan };
    if (current.plan !== expectedPlan)
      throw Object.assign(new Error('El plan cambió. Actualizá la lista y volvé a intentar.'), {
        statusCode: 409,
      });
    await tx.user.update({ where: { id: targetId }, data: { plan }, select: { id: true } });
    await tx.adminPlanChange.create({
      data: { actorId, targetId, previousPlan: current.plan, nextPlan: plan },
    });
    return { plan };
  });
}
